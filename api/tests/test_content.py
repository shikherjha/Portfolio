"""Nothing private reaches the public call."""

import re
from pathlib import Path

import pytest

from app.brain.prompts import PERSONA

# Words that must never be in what the models are given.
PRIVATE_WORDS = [
    "shreya",
    "richa",
    "dadi",
    "tanu",
    "simone",
    "jee",
    "indore",
    "kota",
    "telegram",
    "gambl",
    "mutual",
    "anxious",
    "validation",
    "soni",
    "kumar",
    "solanki",
    "pathak",
    "arora",
]
APP = Path(__file__).parents[1] / "app"


@pytest.mark.parametrize("word", PRIVATE_WORDS)
def test_no_private_word_in_what_the_models_read(word: str) -> None:
    assert not re.search(rf"\b{word}", PERSONA, re.I)


def test_no_code_opens_a_private_folder() -> None:
    for path in APP.rglob("*.py"):
        assert not re.search(r"""["'/]private["'/]""", path.read_text()), path


def test_the_content_folder_holds_no_transcripts() -> None:
    names = {path.name for path in (APP / "content").iterdir() if path.suffix != ".py"}
    assert names <= {"persona.md", "memory.md", "eggs.json", "voices.json", "__pycache__"}
