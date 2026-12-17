"""How words are written for the voice.

Indian names go in Hindi letters, or the voice reads them the American way (and spells out "Jha").
Never leave 's on a Hindi-letter word: the voice then reads the letters out one by one.
"""

import re
from collections.abc import AsyncIterable, AsyncIterator
from typing import Any

# Pattern to Hindi spelling. Order matters: longer names come before the shorter ones inside them.
NAMES = {
    r"shikh[ae]r|shi-khar": "शिखर",
    "bhavya": "भव्य",
    "uttam": "उत्तम",
    "virat": "विराट",
    "shaurya": "शौर्य",
    "ayush": "आयुष",
    "tushar": "तुषार",
    "jha saab": "झा साब",
    "jha": "झा",
    "didi": "दीदी",
    "rewa": "रीवा",
    "poha": "पोहा",
    "anuv jain": "अनुव जैन",
    "anuv": "अनुव",
    "aman": "अमन",
    "navjot ahuja": "नवजोत आहूजा",
    "navjot": "नवजोत",
    r"kr\$na|krsna": "कृष्णा",
    "laila majnu": "लैला मजनू",
    "sardar udham": "सरदार ऊधम",
}
PLAIN = [
    (r"\bstoreOS\b", "store O S"),
    (r"\bgetsig\.in\b", "get sig dot in"),
    (r"\bstoreos\.in\b", "store O S dot in"),
    (r"\bAI\b", "A.I."),
    (r"\bYC\b", "Y.C."),
]
# A comma there drags the name out. In a list of names it stays.
BHAVYA_COMMA = re.compile(r"\b([Bb]havya),(?=\s+[a-z])")
# Words that must wait for the word after them, because it changes how they are written.
WAITS_FOR_NEXT = re.compile(r"(?i)(\bbhavya,|\b(jha|anuv|navjot|laila|sardar))\s+$")
POSSESSIVE_ENDING = "ज़"


def for_voice(text: str) -> str:
    for pattern, spoken in PLAIN:
        text = re.sub(pattern, spoken, text)
    text = BHAVYA_COMMA.sub(r"\1", text)
    for pattern, hindi in NAMES.items():
        text = _write_name(text, pattern, hindi)
    return text


def _write_name(text: str, pattern: str, hindi: str) -> str:
    def spelled(match: re.Match[str]) -> str:
        return hindi + (POSSESSIVE_ENDING if match[2] else "")

    return re.sub(rf"(?i)(?<!\w)({pattern})(['’]s)?(?!\w)", spelled, text)


async def stream_for_voice(pieces: AsyncIterable[Any]) -> AsyncIterator[Any]:
    """Pass on whole words only. Things that are not text (flush marks) go through as they are."""
    waiting = ""
    async for piece in pieces:
        if not isinstance(piece, str):
            if waiting:
                yield for_voice(waiting)
                waiting = ""
            yield piece
            continue
        ready, waiting = _split_ready(waiting + piece)
        if ready:
            yield for_voice(ready)
    if waiting:
        yield for_voice(waiting)


def _split_ready(text: str) -> tuple[str, str]:
    """Split into what can be spoken now and what has to wait for more text."""
    last_space = max(text.rfind(" "), text.rfind("\n"))
    if last_space < 0:
        return "", text
    ready = text[: last_space + 1]
    if hold := WAITS_FOR_NEXT.search(ready):
        ready = ready[: hold.start()]
    return ready, text[len(ready) :]
