"""Talks to the two models: Claude for the facts, a fast Sarvam model for the first sentence."""

import json
import logging
import re
from collections.abc import AsyncIterator
from typing import Any

import anthropic
import httpx

from app.brain import prompts
from app.brain.fixed_lines import Turn
from app.brain.guards import DOES_NOT_KNOW, TALKS_ABOUT_NOTES
from app.config import Settings
from app.costs import Spending

log = logging.getLogger("portfolio.call")

Message = dict[str, str]

# Haiku: about 20x cheaper than Sonnet 5.5 and held up as well on a side-by-side test (Dec 2026).
CLAUDE_MODEL = "claude-haiku-5-5"
CLAUDE_MAX_TOKENS = 400
REFUSAL = "Yeah, not going there. Ask me something else."

FAST_MODEL = "sarvam-105b-conversations"
FAST_URL = "https://api.sarvam.ai/v1/chat/completions"
OPENING_MAX_TOKENS = 60
OPENING_TEMPERATURE = 0.5
LONGEST_OPENING = 110

STAGE_DIRECTION = re.compile(r"\[[^\]]*\]|\*+|<[^>]*>")
FIRST_SENTENCE = re.compile(r"^.{8,}?[.?!](?=\s|$)", re.S)
# The fast model gets numbers wrong, so an opening with one is not used.
NUMBER = re.compile(r"\d|\b(thousand|hundred|percent)\b", re.I)
DIGIT = re.compile(r"\d")


def as_messages(turns: list[Turn]) -> list[Message]:
    """Alternating turns that start with the caller, as the Claude API wants them."""
    messages = [{"role": "user", "content": "[The call connects.]"}]
    for role, text in turns:
        if not text.strip():
            continue
        if messages[-1]["role"] == role:
            messages[-1]["content"] += "\n" + text
        else:
            messages.append({"role": role, "content": text})
    if messages[-1]["role"] == "assistant":
        messages.append({"role": "user", "content": "[They said nothing.]"})
    return messages


def with_instruction(messages: list[Message], instruction: str) -> list[Message]:
    """The same messages with an instruction under the caller's last words."""
    last = messages[-1]["content"] + "\n\n" + instruction
    return messages[:-1] + [{"role": "user", "content": last}]


class Models:
    def __init__(
        self, claude: anthropic.AsyncAnthropic, fast: httpx.AsyncClient, spending: Spending
    ) -> None:
        self._claude = claude
        self._fast = fast
        self.spending = spending

    @classmethod
    def from_settings(cls, settings: Settings) -> "Models":
        claude = anthropic.AsyncAnthropic(
            api_key=settings.anthropic_api_key, max_retries=1, timeout=20
        )
        fast = httpx.AsyncClient(
            timeout=6,
            headers={"Authorization": "Bearer " + settings.sarvam_api_key},
            # Keeps the connection warm between turns, so the opening sentence stays quick.
            limits=httpx.Limits(keepalive_expiry=300),
        )
        return cls(claude, fast, Spending.from_settings(settings))

    async def aclose(self) -> None:
        """Each call has its own clients; close them when the call ends."""
        await self._fast.aclose()
        await self._claude.close()

    async def stream_claude(self, messages: list[Message]) -> AsyncIterator[str]:
        # The persona is the same in every answer, so it is cached and costs a fraction.
        persona = {
            "type": "text",
            "text": prompts.PERSONA,
            "cache_control": {"type": "ephemeral"},
        }
        async with self._claude.messages.stream(
            model=CLAUDE_MODEL,
            max_tokens=CLAUDE_MAX_TOKENS,
            system=[persona],
            messages=messages,
            extra_body={
                "thinking": {"type": "disabled"},
                "output_config": {"effort": "low"},
            },
        ) as stream:
            recorded = False
            try:
                async for text in stream.text_stream:
                    yield text
                final = await stream.get_final_message()
                self.spending.record(final.usage)
                recorded = True
                if final.stop_reason == "refusal":
                    yield REFUSAL
            finally:
                # A cancelled answer (the fast opening won, or the caller cut in) is billed too.
                if not recorded:
                    self._record_so_far(stream)

    def _record_so_far(self, stream: Any) -> None:
        try:
            usage = stream.current_message_snapshot.usage
        except Exception:  # noqa: BLE001  cancelled before the answer began: nothing to read
            return
        try:
            self.spending.record(usage)
        except Exception:  # noqa: BLE001  never let bookkeeping break a hang-up
            log.warning("could not record the cost of a cancelled answer")

    async def write_opening(self, messages: list[Message]) -> str:
        """The first sentence from the fast model, whole, or an empty string."""
        request = {
            "model": FAST_MODEL,
            "messages": [
                {"role": "system", "content": prompts.PERSONA},
                *with_instruction(messages, prompts.OPENING),
            ],
            "stream": True,
            "max_tokens": OPENING_MAX_TOKENS,
            "temperature": OPENING_TEMPERATURE,
        }
        raw = ""
        async with self._fast.stream("POST", FAST_URL, json=request) as response:
            if response.status_code >= 300:
                return ""
            async for line in response.aiter_lines():
                if not line.startswith("data: ") or line.endswith("[DONE]"):
                    continue
                raw += _streamed_text(line)
                sentence = FIRST_SENTENCE.search(_without_stage_directions(raw))
                if sentence and not NUMBER.search(sentence[0]):
                    return sentence[0]
        return _usable_opening(_without_stage_directions(raw))

    async def is_safe(self, messages: list[Message], sentence: str) -> bool:
        """The fast model checks its own sentence against the notes. Any doubt: don't say it."""
        if DOES_NOT_KNOW.search(sentence) or TALKS_ABOUT_NOTES.search(sentence):
            return False
        question = prompts.CHECK.format(
            q=messages[-1]["content"].replace('"', "'"), said=sentence.replace('"', "'")
        )
        request = {
            "model": FAST_MODEL,
            "messages": [
                {"role": "system", "content": prompts.PERSONA},
                {"role": "user", "content": question},
            ],
            "max_tokens": 4,
            "temperature": 0,
        }
        response = await self._fast.post(FAST_URL, json=request)
        if response.status_code >= 300:
            return False
        verdict = response.json()["choices"][0]["message"].get("content") or ""
        return verdict.strip().upper().startswith("YES")


def _streamed_text(line: str) -> str:
    """The new text in one line of the fast model's event stream."""
    event: dict[str, Any] = json.loads(line.removeprefix("data: "))
    choices = event.get("choices") or [{}]
    return choices[0].get("delta", {}).get("content") or ""


def _without_stage_directions(text: str) -> str:
    return STAGE_DIRECTION.sub("", text).strip()


def _usable_opening(text: str) -> str:
    """The stream ended without a clear first sentence: use it only if it is one short sentence."""
    if not 0 < len(text) < LONGEST_OPENING:
        return ""
    if text[-1] not in ".?!" or DIGIT.search(text):
        return ""
    return text
