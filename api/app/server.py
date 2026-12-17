"""Starts a call for the page, and says no when there are too many.

POST /call     {"voice": name} starts a call, {"end": room} ends one
GET  /healthz  for the container health check
"""

import asyncio
import json
import logging
import sqlite3
from collections.abc import AsyncIterator
from contextlib import suppress
from dataclasses import dataclass

from aiohttp import web

from app.config import ConfigError, Settings, is_ip_address, load_settings
from app.database import Database
from app.limits import CallLimits
from app.tokens import call_token
from app.voices import known_voice

log = logging.getLogger("portfolio.api")

MAX_BODY_BYTES = 2048
MAX_TEXT_LENGTH = 100
DELETE_OLD_EVERY_SECONDS = 60 * 60

SETTINGS = web.AppKey("settings", Settings)
DATABASE = web.AppKey("database", Database)
LIMITS = web.AppKey("limits", CallLimits)


@dataclass(frozen=True)
class CallRequest:
    voice: str | None
    end: str | None


class BadBody(Exception):
    """The request body is not something the page would send."""


def create_app(settings: Settings, limits: CallLimits | None = None) -> web.Application:
    database = Database(settings.database_path)
    app = web.Application(client_max_size=MAX_BODY_BYTES)
    app[SETTINGS] = settings
    app[DATABASE] = database
    app[LIMITS] = limits or CallLimits(database, settings)
    app.router.add_post("/call", handle_call)
    app.router.add_options("/call", handle_preflight)
    app.router.add_get("/healthz", handle_health)
    app.cleanup_ctx.append(_delete_old_rows)
    return app


async def handle_preflight(request: web.Request) -> web.Response:
    return web.Response(headers=_cors_headers(request))


async def handle_call(request: web.Request) -> web.Response:
    headers = _cors_headers(request)
    if not _origin_allowed(request):
        return web.json_response({"error": "no"}, status=403, headers=headers)
    try:
        body = await _read_body(request)
    except web.HTTPRequestEntityTooLarge:
        return web.json_response({"error": "too large"}, status=413, headers=headers)
    except BadBody:
        return web.json_response({"error": "bad request"}, status=400, headers=headers)

    limits = request.app[LIMITS]
    if body.end:
        # Accepted so older pages don't see an error; the worker frees the place when the call is over.
        return web.json_response({}, headers=headers)

    room = limits.start_call(_client_ip(request))
    if room is None:
        log.info("call refused: a limit is reached")
        return web.json_response({"error": "busy"}, status=429, headers=headers)
    log.info("call started")
    settings = request.app[SETTINGS]
    token = call_token(settings, room, known_voice(body.voice))
    answer = {"url": settings.livekit_url, "token": token, "room": room}
    return web.json_response(answer, headers=headers)


async def handle_health(request: web.Request) -> web.Response:
    try:
        request.app[DATABASE].read("SELECT 1 FROM calls LIMIT 1")
    except sqlite3.Error:
        return web.json_response({"ok": False}, status=503)
    return web.json_response({"ok": True})


def _origin_allowed(request: web.Request) -> bool:
    return request.headers.get("Origin", "") in request.app[SETTINGS].allowed_origins


def _cors_headers(request: web.Request) -> dict[str, str]:
    origin = request.headers["Origin"] if _origin_allowed(request) else "null"
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "content-type",
        "Vary": "Origin",
    }


async def _read_body(request: web.Request) -> CallRequest:
    """An empty body starts a call with the usual voice. Fields we don't know are ignored."""
    raw = await request.read()
    if not raw.strip():
        return CallRequest(voice=None, end=None)
    try:
        body = json.loads(raw)
    except (ValueError, RecursionError):
        raise BadBody from None
    if not isinstance(body, dict):
        raise BadBody
    return CallRequest(voice=_short_text(body, "voice"), end=_short_text(body, "end"))


def _short_text(body: dict[str, object], name: str) -> str | None:
    value = body.get(name)
    if value is None:
        return None
    if not isinstance(value, str) or len(value) > MAX_TEXT_LENGTH:
        raise BadBody
    return value


def _client_ip(request: web.Request) -> str:
    """The caller's address, used only to make the salted key in limits.py."""
    header = request.app[SETTINGS].client_ip_header
    if header:
        # With a list, only the last entry was written by our own proxy. The rest can be made up.
        address = request.headers.get(header, "").split(",")[-1].strip()
        if is_ip_address(address):
            return address
        log.warning("no caller address in %s; every caller now shares one limit", header)
    return request.remote or "unknown"


async def _delete_old_rows(app: web.Application) -> AsyncIterator[None]:
    """Old rows also go when nobody calls."""

    async def every_hour() -> None:
        while True:
            try:
                app[LIMITS].delete_old()
            except sqlite3.Error as error:
                log.error("could not delete old rows: %s", type(error).__name__)
            await asyncio.sleep(DELETE_OLD_EVERY_SECONDS)

    task = asyncio.create_task(every_hour())
    yield
    task.cancel()
    with suppress(asyncio.CancelledError):
        await task


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    try:
        settings = load_settings("api")
    except ConfigError as error:
        raise SystemExit(f"Settings: {error}") from None
    app = create_app(settings)
    # No access log: it would write every visitor's address to disk.
    web.run_app(app, host=settings.api_host, port=settings.api_port, access_log=None)


if __name__ == "__main__":
    main()
