"""All settings, read from environment variables in one place."""

import ipaddress
import os
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

MIN_SALT_LENGTH = 16


class ConfigError(Exception):
    """A setting is missing or wrong. The message names the variable, never its value."""


@dataclass(frozen=True)
class Settings:
    livekit_url: str
    # repr=False keeps secrets out of logs if a Settings object is ever printed.
    livekit_api_key: str = field(repr=False)
    livekit_api_secret: str = field(repr=False)
    anthropic_api_key: str = field(repr=False)
    sarvam_api_key: str = field(repr=False)
    cartesia_api_key: str = field(repr=False)
    person_salt: str = field(repr=False)
    allowed_origins: frozenset[str]
    agent_name: str
    database_path: Path
    timezone: ZoneInfo
    client_ip_header: str | None
    calls_per_day: int
    calls_per_person: int
    calls_at_once: int
    longest_call_seconds: int
    daily_cap_usd: float
    commit_delay_seconds: float
    api_host: str
    api_port: int
    agent_health_port: int


Role = Literal["api", "agent"]


def load_settings(role: Role, env: Mapping[str, str] | None = None) -> Settings:
    """Each process is given only the keys it uses: the api never holds the model keys."""
    reader = _Reader(os.environ if env is None else env)
    api = role == "api"
    agent = role == "agent"
    return Settings(
        livekit_url=reader.required("LIVEKIT_URL"),
        livekit_api_key=reader.required("LIVEKIT_API_KEY"),
        livekit_api_secret=reader.required("LIVEKIT_API_SECRET"),
        anthropic_api_key=reader.required("ANTHROPIC_API_KEY") if agent else "",
        sarvam_api_key=reader.required("SARVAM_API_KEY") if agent else "",
        cartesia_api_key=reader.required("CARTESIA_API_KEY") if agent else "",
        person_salt=_salt(reader) if api else "",
        allowed_origins=_origins(reader) if api else frozenset(),
        agent_name=reader.text("AGENT_NAME", "shikher-portfolio-call"),
        database_path=Path(reader.text("DATABASE_PATH", "/data/calls.sqlite")),
        timezone=_timezone(reader),
        client_ip_header=reader.text("CLIENT_IP_HEADER", "") or None,
        calls_per_day=reader.number("CALLS_PER_DAY", 60, int),
        calls_per_person=reader.number("CALLS_PER_PERSON", 25, int),
        calls_at_once=reader.number("CALLS_AT_ONCE", 3, int),
        longest_call_seconds=reader.number("LONGEST_CALL_SECONDS", 330, int),
        daily_cap_usd=reader.number("DAILY_CAP_USD", 2.0, float),
        commit_delay_seconds=reader.number("COMMIT_S", 0.75, float),
        api_host=reader.text("API_HOST", "127.0.0.1"),
        api_port=reader.number("API_PORT", 8080, int),
        agent_health_port=reader.number("AGENT_HEALTH_PORT", 8081, int),
    )


class _Reader:
    """An empty variable counts as not set, because compose passes unset ones as empty."""

    def __init__(self, env: Mapping[str, str]) -> None:
        self._env = env

    def text(self, name: str, default: str) -> str:
        return self._env.get(name, "").strip() or default

    def required(self, name: str) -> str:
        value = self.text(name, "")
        if not value:
            raise ConfigError(f"{name} is not set")
        return value

    def number[N: (int, float)](self, name: str, default: N, kind: Callable[[str], N]) -> N:
        raw = self.text(name, "")
        if not raw:
            return default
        try:
            value = kind(raw)
        except ValueError:
            raise ConfigError(f"{name} must be a number") from None
        # Written this way round so that "nan" is refused too.
        if not 0 <= value < float("inf"):
            raise ConfigError(f"{name} must be zero or more")
        return value


def _salt(reader: _Reader) -> str:
    salt = reader.required("PERSON_SALT")
    if len(salt) < MIN_SALT_LENGTH:
        raise ConfigError(f"PERSON_SALT must be at least {MIN_SALT_LENGTH} characters")
    return salt


def _timezone(reader: _Reader) -> ZoneInfo:
    """The daily limits start again at midnight in this timezone."""
    try:
        return ZoneInfo(reader.text("DAY_TIMEZONE", "Asia/Kolkata"))
    except (KeyError, ValueError, OSError):
        raise ConfigError("DAY_TIMEZONE is not a known timezone name") from None


def _origins(reader: _Reader) -> frozenset[str]:
    entries = [entry.strip() for entry in reader.required("ALLOWED_ORIGINS").split(",")]
    origins = frozenset(entry for entry in entries if entry)
    if not origins or not all(_is_origin(origin) for origin in origins):
        raise ConfigError(
            "ALLOWED_ORIGINS must be origins like https://example.com, "
            "separated by commas, with no path and no slash at the end"
        )
    return origins


def _is_origin(text: str) -> bool:
    parts = urlsplit(text)
    return (
        parts.scheme in ("http", "https")
        and bool(parts.hostname)
        and "*" not in text
        and text == f"{parts.scheme}://{parts.netloc}"
    )


def is_ip_address(text: str) -> bool:
    try:
        ipaddress.ip_address(text)
    except ValueError:
        return False
    return True
