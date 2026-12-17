"""The texts behind the voice. Personal: keep this folder in a private repository."""

from pathlib import Path

FOLDER = Path(__file__).parent


def read_content(name: str) -> str:
    return (FOLDER / name).read_text(encoding="utf-8")
