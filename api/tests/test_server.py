import json
from collections.abc import AsyncIterator, Callable

import jwt
import pytest
from aiohttp.test_utils import TestClient, TestServer

from app.config import Settings
from app.database import Database
from app.limits import CallLimits
from app.server import create_app
from tests.conftest import Clock

SITE = {"Origin": "https://shikher.example"}


@pytest.fixture
async def client_for(clock: Clock) -> AsyncIterator[Callable[[Settings], TestClient]]:
    """Starts the api on a test port. Several may share one database file, as after a restart."""
    started: list[TestClient] = []

    async def start(settings: Settings) -> TestClient:
        limits = CallLimits(Database(settings.database_path), settings, now=clock)
        client = TestClient(TestServer(create_app(settings, limits)))
        await client.start_server()
        started.append(client)
        return client

    yield start
    for client in started:
        await client.close()


@pytest.fixture
async def client(client_for, settings: Settings) -> TestClient:
    return await client_for(settings)


async def test_health(client: TestClient) -> None:
    response = await client.get("/healthz")
    assert response.status == 200
    assert await response.json() == {"ok": True}


async def test_unknown_origin_gets_403(client: TestClient) -> None:
    for headers in ({"Origin": "https://evil.example"}, {}):
        response = await client.post("/call", json={}, headers=headers)
        assert response.status == 403
        assert await response.json() == {"error": "no"}
        assert response.headers["Access-Control-Allow-Origin"] == "null"


async def test_preflight(client: TestClient) -> None:
    response = await client.options("/call", headers=SITE)
    assert response.status == 200
    assert response.headers["Access-Control-Allow-Origin"] == "https://shikher.example"
    assert response.headers["Access-Control-Allow-Headers"] == "content-type"
    assert response.headers["Vary"] == "Origin"


async def test_a_call_gets_url_token_and_room(client: TestClient, settings: Settings) -> None:
    response = await client.post("/call", json={"voice": "E-autopilot"}, headers=SITE)
    assert response.status == 200
    assert response.headers["Access-Control-Allow-Origin"] == "https://shikher.example"
    body = await response.json()
    assert set(body) == {"url", "token", "room"}
    assert body["url"] == settings.livekit_url
    assert body["room"].startswith("portfolio-") and len(body["room"]) == len("portfolio-") + 12

    claims = jwt.decode(
        body["token"],
        settings.livekit_api_secret,
        algorithms=["HS256"],
        options={"verify_aud": False},
    )
    assert claims["exp"] - claims["nbf"] == 120
    assert claims["sub"].startswith("caller-")
    grant = claims["video"]
    assert grant["roomJoin"] is True and grant["room"] == body["room"]
    assert grant["canPublishSources"] == ["microphone"]
    assert grant["canPublishData"] is False
    room = claims["roomConfig"]
    assert room["emptyTimeout"] == 20 and room["departureTimeout"] == 5
    assert room["maxParticipants"] == 3
    (dispatch,) = room["agents"]
    assert dispatch["agentName"] == settings.agent_name
    assert json.loads(dispatch["metadata"]) == {"voice": "E-autopilot"}


@pytest.mark.parametrize("voice", [None, "Z-unknown", ""])
async def test_unknown_voice_falls_back(client: TestClient, settings: Settings, voice) -> None:
    response = await client.post("/call", json={"voice": voice}, headers=SITE)
    token = (await response.json())["token"]
    claims = jwt.decode(token, options={"verify_signature": False})
    assert json.loads(claims["roomConfig"]["agents"][0]["metadata"]) == {"voice": "D-roommate"}


async def test_empty_body_starts_a_call(client: TestClient) -> None:
    response = await client.post("/call", data=b"", headers=SITE)
    assert response.status == 200


async def test_busy_is_429(client_for, make_settings) -> None:
    client = await client_for(make_settings(CALLS_AT_ONCE="1"))
    assert (await client.post("/call", json={}, headers=SITE)).status == 200
    response = await client.post("/call", json={}, headers=SITE)
    assert response.status == 429
    assert await response.json() == {"error": "busy"}
    assert response.headers["Access-Control-Allow-Origin"] == "https://shikher.example"


async def test_end_from_the_page_does_not_free_a_place(client_for, make_settings) -> None:
    # Only the worker frees a place, when its call is really over (see CallLimits.end_call).
    client = await client_for(make_settings(CALLS_AT_ONCE="1"))
    room = (await (await client.post("/call", json={}, headers=SITE)).json())["room"]
    ended = await client.post("/call", json={"end": room}, headers=SITE)
    assert ended.status == 200 and await ended.json() == {}
    assert (await client.post("/call", json={}, headers=SITE)).status == 429


async def test_limits_survive_a_restart(client_for, make_settings) -> None:
    settings = make_settings(CALLS_PER_DAY="2")
    first = await client_for(settings)
    for _ in range(2):
        assert (await first.post("/call", json={}, headers=SITE)).status == 200
    await first.close()
    second = await client_for(settings)
    assert (await second.post("/call", json={}, headers=SITE)).status == 429


@pytest.mark.parametrize(
    "body",
    [
        b"{not json",
        b"[1, 2]",
        b'"text"',
        b'{"voice": 7}',
        b'{"end": ["portfolio-x"]}',
        b'{"end": true}',
        json.dumps({"voice": "x" * 101}).encode(),
    ],
)
async def test_bad_body_is_400(client: TestClient, body: bytes) -> None:
    response = await client.post("/call", data=body, headers=SITE)
    assert response.status == 400
    assert await response.json() == {"error": "bad request"}


async def test_large_body_is_refused(client: TestClient) -> None:
    response = await client.post("/call", data=b"{" + b" " * 5000 + b"}", headers=SITE)
    assert response.status == 413


async def test_other_methods_are_refused(client: TestClient) -> None:
    assert (await client.get("/call", headers=SITE)).status == 405


async def test_client_address_from_the_named_header(client_for, make_settings) -> None:
    client = await client_for(
        make_settings(CLIENT_IP_HEADER="CF-Connecting-IP", CALLS_PER_PERSON="1")
    )
    one = {**SITE, "CF-Connecting-IP": "203.0.113.7"}
    other = {**SITE, "CF-Connecting-IP": "203.0.113.8"}
    assert (await client.post("/call", json={}, headers=one)).status == 200
    assert (await client.post("/call", json={}, headers=one)).status == 429
    assert (await client.post("/call", json={}, headers=other)).status == 200


async def test_a_made_up_header_falls_back_to_the_socket(client_for, make_settings) -> None:
    client = await client_for(
        make_settings(CLIENT_IP_HEADER="CF-Connecting-IP", CALLS_PER_PERSON="1")
    )
    assert (
        await client.post("/call", json={}, headers={**SITE, "CF-Connecting-IP": "junk"})
    ).status == 200
    # "junk" is not an address, so this is the same person (the test socket) again.
    assert (
        await client.post("/call", json={}, headers={**SITE, "CF-Connecting-IP": "nope"})
    ).status == 429
