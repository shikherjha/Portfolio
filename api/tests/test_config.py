import pytest

from app.config import ConfigError, load_settings
from tests.conftest import FAKE_ENV

API_NEEDS = [
    "LIVEKIT_URL",
    "LIVEKIT_API_KEY",
    "LIVEKIT_API_SECRET",
    "PERSON_SALT",
    "ALLOWED_ORIGINS",
]
AGENT_NEEDS = [
    "LIVEKIT_URL",
    "LIVEKIT_API_KEY",
    "LIVEKIT_API_SECRET",
    "ANTHROPIC_API_KEY",
    "SARVAM_API_KEY",
    "CARTESIA_API_KEY",
]


def without(name: str) -> dict[str, str]:
    return {key: value for key, value in FAKE_ENV.items() if key != name}


@pytest.mark.parametrize("name", API_NEEDS)
def test_api_names_a_missing_variable(name: str) -> None:
    with pytest.raises(ConfigError, match=f"^{name} is not set$"):
        load_settings("api", without(name))


@pytest.mark.parametrize("name", AGENT_NEEDS)
def test_agent_names_a_missing_variable(name: str) -> None:
    with pytest.raises(ConfigError, match=f"^{name} is not set$"):
        load_settings("agent", without(name))


def test_empty_counts_as_missing() -> None:
    with pytest.raises(ConfigError, match="LIVEKIT_URL"):
        load_settings("api", {**FAKE_ENV, "LIVEKIT_URL": "   "})


def test_each_process_gets_only_its_own_keys() -> None:
    model_keys = ("ANTHROPIC_API_KEY", "SARVAM_API_KEY", "CARTESIA_API_KEY")
    api_env = {key: value for key, value in FAKE_ENV.items() if key not in model_keys}
    api = load_settings("api", api_env)
    assert api.anthropic_api_key == api.sarvam_api_key == api.cartesia_api_key == ""

    agent_env = {
        key: value
        for key, value in FAKE_ENV.items()
        if key not in ("PERSON_SALT", "ALLOWED_ORIGINS")
    }
    agent = load_settings("agent", agent_env)
    assert agent.person_salt == ""
    assert agent.cartesia_api_key == "fake-cartesia"


def test_defaults_match_the_live_prototype() -> None:
    settings = load_settings("api", {**FAKE_ENV, "AGENT_NAME": ""})
    assert settings.agent_name == "shikher-portfolio-call"
    assert settings.calls_per_day == 60
    assert settings.calls_per_person == 25
    assert settings.calls_at_once == 3
    assert settings.longest_call_seconds == 330
    assert settings.daily_cap_usd == 2.0
    assert settings.commit_delay_seconds == 0.75
    assert settings.client_ip_header is None
    assert settings.allowed_origins == {"https://shikher.example", "http://localhost:4173"}


def test_limits_come_from_the_environment() -> None:
    env = {**FAKE_ENV, "CALLS_PER_DAY": "5", "DAILY_CAP_USD": "0.5", "CLIENT_IP_HEADER": "X-Real"}
    settings = load_settings("api", env)
    assert settings.calls_per_day == 5
    assert settings.daily_cap_usd == 0.5
    assert settings.client_ip_header == "X-Real"


@pytest.mark.parametrize("bad", ["many", "-1", "nan", "inf", "1.5"])
def test_a_bad_number_is_named_without_its_value(bad: str) -> None:
    with pytest.raises(ConfigError) as error:
        load_settings("api", {**FAKE_ENV, "CALLS_PER_DAY": bad})
    assert "CALLS_PER_DAY" in str(error.value)
    assert bad not in str(error.value)


@pytest.mark.parametrize(
    "origins",
    ["*", "https://a.example/", "https://a.example/path", "a.example", "ftp://a.example", " , "],
)
def test_bad_origins_are_refused(origins: str) -> None:
    with pytest.raises(ConfigError, match="ALLOWED_ORIGINS"):
        load_settings("api", {**FAKE_ENV, "ALLOWED_ORIGINS": origins})


def test_a_short_salt_is_refused_without_showing_it() -> None:
    with pytest.raises(ConfigError, match="PERSON_SALT") as error:
        load_settings("api", {**FAKE_ENV, "PERSON_SALT": "shortsalt"})
    assert "shortsalt" not in str(error.value)


def test_an_unknown_timezone_is_refused() -> None:
    with pytest.raises(ConfigError, match="DAY_TIMEZONE"):
        load_settings("api", {**FAKE_ENV, "DAY_TIMEZONE": "Mars/Olympus"})


def test_secrets_stay_out_of_repr() -> None:
    settings = load_settings("agent", FAKE_ENV)
    text = repr(settings)
    for name in ("LIVEKIT_API_SECRET", "ANTHROPIC_API_KEY", "SARVAM_API_KEY", "CARTESIA_API_KEY"):
        assert FAKE_ENV[name] not in text
