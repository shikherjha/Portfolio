"""Names are written for the voice the same way however the text arrives in pieces."""

import random
from collections.abc import AsyncIterator

import pytest

from app.speech_names import for_voice, stream_for_voice

EXPECTED = {
    "My roommate is Bhavya, he is always lying down.": (
        "My roommate is भव्य he is always lying down."
    ),
    "Bhavya's bed. Bhavya’s bed.": "भव्यज़ bed. भव्यज़ bed.",
    "With Bhavya, Uttam, and Virat's bat.": "With भव्य, उत्तम, and विराटज़ bat.",
    "It was Bhavya.": "It was भव्य.",
    "Shikher Jha, founder of storeOS.": "शिखर झा, founder of store O S.",
    "A teacher called me Jha Saab.": "A teacher called me झा साब.",
    "Anuv Jain and KR$NA, mostly.": "अनुव जैन and कृष्णा, mostly.",
    "I'm from Rewa, and didi's there.": "I'm from रीवा, and दीदीज़ there.",
    "Human beings, a man, amanda, rewarding.": "Human beings, a man, amanda, rewarding.",
    "Laila Majnu is sad.": "लैला मजनू is sad.",
}
SPLITS = 60


async def in_pieces(text: str, chance: random.Random) -> AsyncIterator[str]:
    while text:
        size = chance.randint(1, 5)
        yield text[:size]
        text = text[size:]


@pytest.mark.parametrize(("written", "spoken"), EXPECTED.items())
async def test_random_splits(written: str, spoken: str) -> None:
    chance = random.Random(written)
    for _ in range(SPLITS):
        heard = "".join([piece async for piece in stream_for_voice(in_pieces(written, chance))])
        assert heard == spoken


@pytest.mark.parametrize(("written", "spoken"), EXPECTED.items())
def test_whole_text(written: str, spoken: str) -> None:
    assert for_voice(written) == spoken


async def test_other_items_pass_through_and_flush() -> None:
    marker = object()

    async def items() -> AsyncIterator[object]:
        yield "Hi Bhav"
        yield "ya "
        yield marker
        yield "and Jha"

    out = [item async for item in stream_for_voice(items())]
    assert out == ["Hi ", "भव्य ", marker, "and ", "झा"]


def test_plain_words() -> None:
    assert for_voice("AI at YC, see getsig.in and storeos.in") == (
        "A.I. at Y.C., see get sig dot in and store O S dot in"
    )
