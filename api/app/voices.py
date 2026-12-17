"""The cloned voices a call may use."""

import json

from app.content import read_content

DEFAULT_VOICE = "D-roommate"
# Name to Cartesia voice id.
VOICES: dict[str, str] = json.loads(read_content("voices.json"))


def known_voice(name: str | None) -> str:
    return name if name in VOICES else DEFAULT_VOICE
