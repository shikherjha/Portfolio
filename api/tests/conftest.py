"""Shared test helpers. Every key here is fake: tests never reach a real service."""

import importlib
import os
import sys
from collections.abc import Callable
from pathlib import Path
from types import ModuleType

import pytest

from app.config import Settings, load_settings

# The running prototype this package was made from, if it is next to this folder.
LIVE_AGENT = Path(os.environ.get("LIVE_AGENT_DIR") or Path(__file__).parents[2] / "agent")

FAKE_ENV = {
    "LIVEKIT_URL": "wss://example.livekit.cloud",
    "LIVEKIT_API_KEY": "fake-livekit-key",
    "LIVEKIT_API_SECRET": "fake-livekit-secret-that-is-long-enough-for-signing",
    "ANTHROPIC_API_KEY": "fake-anthropic",
    "SARVAM_API_KEY": "fake-sarvam",
    "CARTESIA_API_KEY": "fake-cartesia",
    "PERSON_SALT": "a-fake-salt-of-enough-length",
    "ALLOWED_ORIGINS": "https://shikher.example, http://localhost:4173",
    "AGENT_NAME": "shikher-portfolio-call-test",
}


@pytest.fixture
def make_settings(tmp_path: Path) -> Callable[..., Settings]:
    """Settings for one test, with a database in the test's own folder."""

    def make(role: str = "api", **changes: str) -> Settings:
        env = {**FAKE_ENV, "DATABASE_PATH": str(tmp_path / "calls.sqlite"), **changes}
        return load_settings(role, {name: value for name, value in env.items() if value})

    return make


@pytest.fixture
def settings(make_settings: Callable[..., Settings]) -> Settings:
    return make_settings()


class Clock:
    """A clock the test moves by hand."""

    def __init__(self, start: float) -> None:
        self.now = start

    def __call__(self) -> float:
        return self.now

    def advance(self, seconds: float) -> None:
        self.now += seconds


# 2026-12-17 12:00 in India (06:30 UTC).
NOON_IN_INDIA = 1797489000.0


@pytest.fixture
def clock() -> Clock:
    return Clock(NOON_IN_INDIA)


@pytest.fixture(scope="session")
def live() -> dict[str, ModuleType]:
    """The live prototype's modules. Imported, never run: no keys are read and nothing is sent."""
    if not (LIVE_AGENT / "brain_old.py").exists():
        pytest.skip("the live prototype (agent/) is not next to this folder")
    # Its cost module only counts real calls when COST_TAG is "call".
    os.environ.pop("COST_TAG", None)
    sys.path.insert(0, str(LIVE_AGENT))
    # agent/ is read-only for us: no bytecode cache files written there.
    sys.dont_write_bytecode = True
    try:
        names = ["brain_old", "cost", "decline", "say", "whole_turn"]
        return {name: importlib.import_module(name) for name in names}
    finally:
        sys.path.remove(str(LIVE_AGENT))
        sys.dont_write_bytecode = False
