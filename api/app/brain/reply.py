"""Puts one reply together.

1. Some questions get a fixed line and no model.
2. Otherwise both models start at once. The fast one writes an opening sentence and checks it.
3. If that is ready in time it is spoken, and Claude writes the rest after it.
4. If not, Claude's whole answer is used. It has been running since the start, so a rejected
   opening costs no extra wait.
Every sentence is screened before the voice gets it.

`notes` collects timings and what happened. Never words: it is logged and sent to the page.
"""

import asyncio
import re
import time
from collections.abc import AsyncIterator, Iterator
from typing import Any

import httpx

from app.brain import prompts
from app.brain.fixed_lines import SPENT_FOR_TODAY, Turn, dodge, fixed_line
from app.brain.guards import TALKS_ABOUT_NOTES, TOUCHY, StopAfterDecline
from app.brain.models import Message, Models, as_messages, with_instruction

Notes = dict[str, Any]

# No opening sentence by then: Claude answers alone.
OPENING_WAIT_SECONDS = 0.9
# Claude alone and still silent by then: one small sound first. It claims nothing.
SOUND_AFTER_SECONDS = 0.8
# After a goodbye a "Hmm." would be odd, so wait much longer before making a sound.
SOUND_AFTER_BYE_SECONDS = 9
SOUNDS = ["Hmm.", "Okay.", "Right."]
BYE = re.compile(r"\b(bye|goodbye|see you|take care|good night)\b", re.I)

# After a sound, Claude's own "Hmm, " or "Okay. " at the start is cut. This much text shows it.
ENOUGH_TO_SEE_START = 24
STARTS_WITH_SOUND = re.compile(r"^((hmm|right|okay|yeah|ha)\b[,.]+\s*)+", re.I)

SENTENCE_END = re.compile(r"[.?!][\"')]*\s+")
NOTHING_TO_ADD = "DONE"
# Marks a fixed line in the timings, which no model could be quick enough to reach.
FIXED_LINE_MS = 1


async def speak(models: Models, turns: list[Turn], notes: Notes) -> AsyncIterator[str]:
    """What the voice gets: one whole sentence at a time, minus anything it must not say."""
    screen = _SentenceScreen(notes)
    async for piece in _draft(models, turns, notes):
        if piece.strip() in SOUNDS:
            yield piece
            continue
        for sentence in screen.add(piece):
            yield sentence
    for sentence in screen.finish():
        yield sentence
    if screen.dropped:
        notes["cut"] = screen.dropped
    if not screen.passed:
        yield dodge(turns)


class _SentenceScreen:
    """Collects pieces of text into sentences and drops the ones that must not be spoken."""

    def __init__(self, notes: Notes) -> None:
        self._notes = notes
        self._text = ""
        self._stop_after_decline = StopAfterDecline()
        self.passed = 0
        self.dropped = 0

    def add(self, piece: str) -> Iterator[str]:
        self._text += piece
        while end := SENTENCE_END.search(self._text):
            sentence, self._text = self._text[: end.end()], self._text[end.end() :]
            yield from self._screened(sentence)

    def finish(self) -> Iterator[str]:
        if self._text.strip():
            yield from self._screened(self._text)

    def _screened(self, sentence: str) -> Iterator[str]:
        if self._allowed(sentence):
            self.passed += 1
            yield sentence
        else:
            self.dropped += 1

    def _allowed(self, sentence: str) -> bool:
        if TALKS_ABOUT_NOTES.search(sentence):
            return False
        # A fixed line is said as written, also when it goes on after a decline.
        if self._notes.get("first_ms") == FIXED_LINE_MS:
            return True
        return self._stop_after_decline.keep(sentence)


async def _draft(models: Models, turns: list[Turn], notes: Notes) -> AsyncIterator[str]:
    """The reply before screening."""
    started = time.perf_counter()
    if models.spending.over_limit():
        notes["capped"] = True
        yield _as_fixed(SPENT_FOR_TODAY, notes)
        return
    if line := fixed_line(turns):
        yield _as_fixed(line, notes)
        return

    messages = as_messages(turns)
    whole_answer = _Background(
        models.stream_claude(with_instruction(messages, prompts.WHOLE_ANSWER))
    )
    try:
        opening = await _opening_in_time(models, messages, turns[-1][1], notes)
        if not opening:
            async for text in _claude_alone(whole_answer, turns, started, notes):
                yield text
            return
    finally:
        whole_answer.cancel()

    notes["first_ms"] = _ms_since(started)
    yield opening + " "
    async for text in _rest_after(models, messages, opening, started, notes):
        yield text


def _as_fixed(line: str, notes: Notes) -> str:
    notes["first_ms"] = notes["rest_ms"] = FIXED_LINE_MS
    return line


def _ms_since(started: float) -> int:
    return round((time.perf_counter() - started) * 1000)


async def _opening_in_time(
    models: Models, messages: list[Message], question: str, notes: Notes
) -> str:
    """A checked opening sentence, or an empty string. Any trouble counts as no opening."""
    try:
        return await asyncio.wait_for(
            _checked_opening(models, messages, question, notes), OPENING_WAIT_SECONDS
        )
    except (TimeoutError, httpx.HTTPError, ValueError, KeyError, IndexError):
        return ""


async def _checked_opening(
    models: Models, messages: list[Message], question: str, notes: Notes
) -> str:
    if TOUCHY.search(question):
        return ""
    sentence = await models.write_opening(messages)
    if sentence and await models.is_safe(messages, sentence):
        return sentence
    notes["held"] = bool(sentence)
    return ""


class _Background:
    """Reads a stream of text in its own task, so it is already running when it is needed."""

    def __init__(self, texts: AsyncIterator[str]) -> None:
        # Holds text, then None at the end or the exception that stopped it.
        self._queue: asyncio.Queue[str | Exception | None] = asyncio.Queue()
        self._task = asyncio.create_task(self._read(texts))

    async def _read(self, texts: AsyncIterator[str]) -> None:
        try:
            async for text in texts:
                self._queue.put_nowait(text)
            self._queue.put_nowait(None)
        except Exception as error:
            self._queue.put_nowait(error)

    async def next(self) -> str | Exception | None:
        return await self._queue.get()

    def cancel(self) -> None:
        self._task.cancel()


async def _claude_alone(
    answer: _Background, turns: list[Turn], started: float, notes: Notes
) -> AsyncIterator[str]:
    """Claude's whole answer, with a small sound first when it is slow."""
    notes["alone"] = True
    try:
        taken = [await asyncio.wait_for(answer.next(), _wait_before_sound(turns, started))]
    except TimeoutError:
        sound = SOUNDS[sum(role == "user" for role, _ in turns) % len(SOUNDS)]
        notes["sound"] = sound
        notes["first_ms"] = _ms_since(started)
        yield sound + " "
        taken = await _start_without_sound(answer)

    while True:
        item = taken.pop(0) if taken else await answer.next()
        if item is None:
            return
        if isinstance(item, Exception):
            raise item
        if "rest_ms" not in notes:
            notes["rest_ms"] = _ms_since(started)
            notes.setdefault("first_ms", notes["rest_ms"])
        yield item


def _wait_before_sound(turns: list[Turn], started: float) -> float:
    if BYE.search(turns[-1][1]):
        return SOUND_AFTER_BYE_SECONDS
    elapsed = time.perf_counter() - started
    return max(0.01, SOUND_AFTER_SECONDS - elapsed)


async def _start_without_sound(answer: _Background) -> list[str | Exception | None]:
    """Take enough of the answer to cut a sound of its own from the start."""
    start = await answer.next()
    if not isinstance(start, str):
        return [start]
    while len(start) < ENOUGH_TO_SEE_START:
        item = await answer.next()
        if not isinstance(item, str):
            return [_cut_sound(start), item]
        start += item
    return [_cut_sound(start)]


def _cut_sound(text: str) -> str:
    text = STARTS_WITH_SOUND.sub("", text) or text
    return text[:1].upper() + text[1:]


async def _rest_after(
    models: Models, messages: list[Message], opening: str, started: float, notes: Notes
) -> AsyncIterator[str]:
    """What Claude adds after the opening sentence. Nothing, when it answers only DONE."""
    instruction = prompts.REST_OF_ANSWER.format(said=opening.replace('"', "'"))
    start = ""
    speaking = False
    async for text in models.stream_claude(with_instruction(messages, instruction)):
        if "rest_ms" not in notes:
            notes["rest_ms"] = _ms_since(started)
        if speaking:
            yield text
            continue
        start += text
        if not _may_be_done(start):
            speaking = True
            yield start


def _may_be_done(text: str) -> bool:
    """True while the text so far could still turn out to be just DONE."""
    text = text.strip()
    return NOTHING_TO_ADD.startswith(text[:4]) and len(text) <= 5
