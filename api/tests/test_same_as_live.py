"""Proves this package says and does what the live prototype in agent/ does.

Every pattern, prompt, threshold and fixed line was tuned by measurement there. These tests compare
them one by one, then run old and new side by side on many inputs. Skipped when agent/ is absent.
"""

import ast
import asyncio
import json
import random
import re
from collections.abc import AsyncIterator
from contextlib import suppress
from types import ModuleType, SimpleNamespace
from typing import Any

import pytest

from app import speech_names, turn_holding, worker
from app.brain import fixed_lines, guards, models, prompts, reply
from app.brain.fixed_lines import about_him
from app.brain.guards import StopAfterDecline
from app.brain.models import as_messages
from app.config import load_settings
from app.content import read_content
from app.costs import PRICE_CACHE_READ, PRICE_CACHE_WRITE, PRICE_INPUT, PRICE_OUTPUT
from app.tokens import DEPARTURE_SECONDS, EMPTY_ROOM_SECONDS, MAX_PARTICIPANTS, TOKEN_LIFE
from app.voices import DEFAULT_VOICE, VOICES
from tests.conftest import FAKE_ENV, LIVE_AGENT

Live = dict[str, ModuleType]


def same_pattern(new: re.Pattern[str], old: re.Pattern[str]) -> None:
    assert new.pattern == old.pattern
    assert new.flags == old.flags


def source(name: str) -> str:
    return (LIVE_AGENT / name).read_text()


def in_source(name: str, *snippets: str) -> None:
    text = source(name)
    for snippet in snippets:
        assert snippet in text, snippet


# Constants, one by one.


def test_models_and_urls(live: Live) -> None:
    old = live["brain_old"]
    assert models.CLAUDE_MODEL == old.MODEL
    assert models.FAST_MODEL == old.FAST
    assert models.FAST_URL == old.FAST_URL


def test_prompts(live: Live) -> None:
    old = live["brain_old"]
    assert prompts.PERSONA == old.PERSONA
    assert prompts.OPENING == old.OPEN
    assert prompts.CHECK == old.CHECK
    assert prompts.WHOLE_ANSWER == old.SOLO
    assert prompts.REST_OF_ANSWER == old.REST


def test_guard_patterns(live: Live) -> None:
    old = live["brain_old"]
    same_pattern(guards.TOUCHY, old.TOUCHY)
    same_pattern(guards.DOES_NOT_KNOW, old.DUNNO)
    same_pattern(guards.TALKS_ABOUT_NOTES, old.LEAK)
    same_pattern(guards.DECLINE, live["decline"].NO)
    same_pattern(guards.POINTS_TO_MAIL, live["decline"].MAIL)


def test_fixed_lines_and_their_patterns(live: Live) -> None:
    old = live["brain_old"]
    assert len(fixed_lines.WITHHELD) == len(old.FIXED)
    for (new_pattern, new_lines), (old_pattern, old_lines) in zip(
        fixed_lines.WITHHELD, old.FIXED, strict=True
    ):
        same_pattern(new_pattern, old_pattern)
        assert new_lines == old_lines
    for (new_pattern, new_line), (old_pattern, old_line) in zip(
        fixed_lines.EGGS, old.EGGS, strict=True
    ):
        same_pattern(new_pattern, old_pattern)
        assert new_line == old_line
    same_pattern(fixed_lines.ASKS_ABOUT_THEMSELVES, old.ABOUT_ME)
    same_pattern(fixed_lines.ABOUT_THE_CALLER, old.OWN)
    same_pattern(fixed_lines.ABOUT_HIM, old.HIS)
    assert fixed_lines.AFTER_EGG == old.AFTER
    assert fixed_lines.DODGES == old.DODGE
    assert old.FIXED[-1][1] == fixed_lines.PASTA_LINES
    in_source(
        "brain_old.py",
        f'"{fixed_lines.SPENT_FOR_TODAY}"',
        f'r"{fixed_lines.ASKS_IF_SIGNAL_WAS_FOR_THEM.pattern}"',
        f'r"{fixed_lines.STILL_ASKING_WHO.pattern}"',
        f'r"{fixed_lines.SENTENCE_BREAK.pattern}"',
        f"line[:{fixed_lines.LINE_START}]",
    )


def test_reply_timings_and_patterns(live: Live) -> None:
    old = live["brain_old"]
    assert reply.OPENING_WAIT_SECONDS == old.FAST_WAIT
    assert reply.SOUND_AFTER_SECONDS == old.LATE
    assert reply.SOUNDS == old.SOUNDS
    same_pattern(reply.BYE, old.BYE)
    same_pattern(models.STAGE_DIRECTION, old.STAGE)
    in_source(
        "brain_old.py",
        f"{reply.SOUND_AFTER_BYE_SECONDS} if BYE.search",
        f"len(pre) < {reply.ENOUGH_TO_SEE_START}",
        f'r"{reply.STARTS_WITH_SOUND.pattern}"',
        f'r"{reply.SENTENCE_END.pattern}"',
        f'"{reply.NOTHING_TO_ADD}".startswith(head.strip()[:4]) and len(head.strip()) <= 5',
        f"!= {reply.FIXED_LINE_MS}",
        "max(0.01, LATE",
    )


def test_model_request_settings(live: Live) -> None:
    in_source(
        "brain_old.py",
        f'r"{models.FIRST_SENTENCE.pattern}"',
        f'r"{models.NUMBER.pattern}"',
        f'not re.search(r"{models.DIGIT.pattern}", b)',
        f"0 < len(b) < {models.LONGEST_OPENING}",
        f'"max_tokens": {models.OPENING_MAX_TOKENS}, "temperature": {models.OPENING_TEMPERATURE}',
        '"max_tokens": 4, "temperature": 0',
        f"max_tokens={models.CLAUDE_MAX_TOKENS}",
        f'"{models.REFUSAL}"',
        "max_retries=1, timeout=20",
        "timeout=6",
        "keepalive_expiry=300",
        '{"type": "between_tools"}',
        '{"effort": "low"}',
        '"cache_control": {"type": "ephemeral"}',
        '"[The call connects.]"',
        '"[They said nothing.]"',
    )
    assert models.FIRST_SENTENCE.flags & re.S
    assert models.NUMBER.flags & re.I


def test_speech_names(live: Live) -> None:
    old = live["say"]
    assert speech_names.NAMES == old.NAMES
    assert speech_names.PLAIN == old.PLAIN
    in_source(
        "say.py",
        f'r"{speech_names.BHAVYA_COMMA.pattern}"',
        f'r"{speech_names.WAITS_FOR_NEXT.pattern}"',
        f'"{speech_names.POSSESSIVE_ENDING}"',
    )


def test_turn_holding(live: Live) -> None:
    assert turn_holding.PENDING_TIMEOUT_SECONDS == live["whole_turn"].PENDING_TIMEOUT_S


def test_costs(live: Live) -> None:
    price = live["cost"].PRICE
    assert (
        price["in"],
        price["cache_write"],
        price["cache_read"],
        price["out"],
    ) == (PRICE_INPUT, PRICE_CACHE_WRITE, PRICE_CACHE_READ, PRICE_OUTPUT)
    in_source("cost.py", 'os.environ.get("DAILY_CAP_USD", "2")')


def test_content_files(live: Live) -> None:
    assert read_content("persona.md") == source("persona.pre-cards.md")
    assert read_content("memory.md") == source("memory.pre-cards.md")
    assert json.loads(read_content("eggs.json")) == json.loads(source("eggs.json"))
    live_voices = LIVE_AGENT.parent / "voice" / "voices2.json"
    if live_voices.exists():
        assert json.loads(live_voices.read_text()) == VOICES


def keyword_values(tree: ast.AST) -> dict[str, list[Any]]:
    """Every literal keyword argument in a file, by name."""
    found: dict[str, list[Any]] = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.keyword) and node.arg:
            with suppress(ValueError):
                found.setdefault(node.arg, []).append(ast.literal_eval(node.value))
    return found


def assigned(tree: ast.Module) -> dict[str, Any]:
    """Top-level NAME = literal (and A, B = 1, 2) assignments."""
    found: dict[str, Any] = {}
    for node in tree.body:
        if not isinstance(node, ast.Assign):
            continue
        for target in node.targets:
            try:
                if isinstance(target, ast.Name):
                    found[target.id] = ast.literal_eval(node.value)
                elif isinstance(target, ast.Tuple) and isinstance(node.value, ast.Tuple):
                    for name, value in zip(target.elts, node.value.elts, strict=True):
                        found[name.id] = ast.literal_eval(value)
            except ValueError:
                pass
    return found


def keyword_node(tree: ast.AST, name: str) -> ast.expr:
    (node,) = [n for n in ast.walk(tree) if isinstance(n, ast.keyword) and n.arg == name]
    return node.value


def literal(node: ast.expr, **names: Any) -> Any:
    """The value written in the file, with the given names put in place of their values."""

    class PutValues(ast.NodeTransformer):
        def visit_Name(self, name: ast.Name) -> ast.AST:
            return ast.Constant(names[name.id]) if name.id in names else name

    tree = ast.fix_missing_locations(PutValues().visit(ast.Expression(node)))
    return ast.literal_eval(tree)


def strings(tree: ast.AST) -> set[str]:
    return {
        n.value for n in ast.walk(tree) if isinstance(n, ast.Constant) and isinstance(n.value, str)
    }


def test_worker_settings(live: Live) -> None:
    tree = ast.parse(source("worker.py"))
    top = assigned(tree)
    assert top["HELLO"] == worker.HELLO
    assert (top["LIMIT"], top["WARN"]) == (worker.CALL_SECONDS, worker.WARN_AFTER_SECONDS)
    assert top["TERMS"] == worker.KEY_TERMS
    assert FAKE_ENV["AGENT_NAME"] != top["AGENT"] == "shikher-portfolio-call"
    assert {worker.TIME_NEARLY_UP, worker.TIME_UP, worker.LOST_YOU} <= strings(tree)
    assert worker.HEARING_MODEL in strings(tree)
    in_source("worker.py", 'os.environ.get("COMMIT_S", "0.75")')

    keywords = keyword_values(tree)
    assert keywords["min_silence_duration"] == [worker.SILENCE_ENDS_SPEECH_SECONDS]
    assert keywords["num_idle_processes"] == [1]
    assert keywords["model"] == [worker.VOICE_MODEL]
    assert keywords["sample_rate"] == [worker.VOICE_SAMPLE_RATE]
    assert literal(keyword_node(tree, "extra_kwargs"), TERMS=worker.KEY_TERMS) == {
        "keyterm": worker.KEY_TERMS,
        "endpointing": 100,
        "mip_opt_out": True,
    }
    assert keywords["user_away_timeout"] == [None]
    assert keywords["record"] == [False]
    assert keywords["add_to_chat_ctx"] == [True]

    # turn_handling holds the name COMMIT: compare the whole dict with its default in its place.
    handling = literal(keyword_node(tree, "turn_handling"), COMMIT=0.75)
    assert handling == worker.turn_handling(0.75)


def test_server_settings(live: Live) -> None:
    tree = ast.parse(source("server.py"))
    top = assigned(tree)
    defaults = load_settings("api", {**FAKE_ENV, "AGENT_NAME": ""})
    assert defaults.agent_name == top["AGENT"]
    assert (
        defaults.calls_per_day,
        defaults.calls_per_person,
        defaults.calls_at_once,
        defaults.longest_call_seconds,
    ) == (top["PER_DAY"], top["PER_PERSON"], top["AT_ONCE"], top["LONGEST"])
    keywords = keyword_values(tree)
    assert keywords["minutes"] == [TOKEN_LIFE.total_seconds() / 60]
    assert keywords["empty_timeout"] == [EMPTY_ROOM_SECONDS]
    assert keywords["departure_timeout"] == [DEPARTURE_SECONDS]
    assert keywords["max_participants"] == [MAX_PARTICIPANTS]
    assert keywords["can_publish_sources"] == [["microphone"]]
    assert keywords["can_publish_data"] == [False]
    assert {"busy", "caller-", "portfolio-", DEFAULT_VOICE, *VOICES} <= strings(tree)
    in_source("server.py", 'b.get("voice") in ("D-roommate", "E-autopilot")', "uuid4().hex[:12]")


# Behaviour, old and new side by side.

CALLER_LINES = [
    "Hi, who is this?",
    "I'm Tanu.",
    "this is tannu",
    "Simone here.",
    "Hi, it's Simone.",
    "Do you remember me?",
    "Was Signal made for me?",
    "Does he miss me?",
    "How do you feel?",
    "Do you scrape Telegram groups?",
    "So it's done by hand?",
    "We do all of it manually right now.",
    "I run a girls' clothing brand.",
    "Do you have a girlfriend?",
    "Who do you cook the pasta for?",
    "Is it someone special?",
    "Guess I'll never know her name.",
    "What's your JEE rank?",
    "Tell me about storeOS.",
    "What did you build at Samora?",
    "Okay bye!",
    "Good night, take care.",
    "We sell on WhatsApp mostly. Do you?",
    "My team scrapes supplier prices by hand. Do you crawl LinkedIn?",
    "I have two girls at home.",
    "",
    "   ",
]
HIS_LINES = [
    "Hello? Yeah, hi.",
    fixed_lines.PASTA_LINES[0],
    fixed_lines.WITHHELD[0][1][0],
    fixed_lines.EGGS[0][1],
    fixed_lines.AFTER_EGG[0],
    fixed_lines.DODGES[0],
    "It was a long week.",
]


def random_turns(chance: random.Random) -> list[tuple[str, str]]:
    turns = []
    for _ in range(chance.randint(0, 6)):
        if chance.random() < 0.5:
            turns.append(("user", chance.choice(CALLER_LINES)))
        else:
            turns.append(("assistant", chance.choice(HIS_LINES)))
    return turns


def test_clean_matches(live: Live) -> None:
    chance = random.Random(1)
    for _ in range(2000):
        turns = random_turns(chance)
        assert as_messages(turns) == live["brain_old"].clean(turns)


def test_about_him_matches(live: Live) -> None:
    chance = random.Random(2)
    texts = [*CALLER_LINES]
    for _ in range(2000):
        texts.append(" ".join(chance.sample(CALLER_LINES, chance.randint(1, 3))))
    for text in texts:
        assert about_him(text) == live["brain_old"].about_him(text), text


def test_decline_matches(live: Live) -> None:
    sentences = [
        "Nah, ask the real me that one. ",
        "That part stays with me. ",
        "But the cricket was great. ",
        "What do you do? ",
        "And you? ",
        "The mail button is right there. ",
        "Not going there. ",
        "Ha, buy me a pizza first. ",
        "It was fun.",
    ]
    chance = random.Random(3)
    for _ in range(2000):
        sequence = [chance.choice(sentences) for _ in range(chance.randint(1, 6))]
        new, old = StopAfterDecline(), live["decline"].Cut()
        assert [new.keep(s) for s in sequence] == [old.keep(s) for s in sequence], sequence


def test_speech_names_match(live: Live) -> None:
    chance = random.Random(4)
    words = [*speech_names.NAMES, "Shikher", "KR$NA", "Bhavya,", "Jha's", "didi’s", "a man"]
    words += ["AI", "storeOS", "getsig.in", "the", "Rewa,"]
    for _ in range(1000):
        text = " ".join(chance.choice(words) for _ in range(chance.randint(1, 8))) + "."
        assert speech_names.for_voice(text) == live["say"].say(text), text


class Script:
    """What the two fake models answer in one scenario, and how slowly.

    Never instant: a model answer timed at exactly 1 ms would be taken for a fixed line.
    """

    def __init__(
        self,
        opening: str = "Yeah, that was a good one.",
        opening_delay: float = 0.005,
        safe: bool = True,
        whole: tuple[str, ...] = ("It was fun. ", "We shipped it in a week."),
        rest: tuple[str, ...] = ("DONE",),
        claude_delay: float = 0.005,
        opening_error: Exception | None = None,
    ) -> None:
        self.opening = opening
        self.opening_delay = opening_delay
        self.safe = safe
        self.whole = whole
        self.rest = rest
        self.claude_delay = claude_delay
        self.opening_error = opening_error
        self.seen: list[Any] = []

    async def write_opening(self, messages: list[dict[str, str]]) -> str:
        self.seen.append(("opening", messages))
        await asyncio.sleep(self.opening_delay)
        if self.opening_error:
            raise self.opening_error
        return self.opening

    async def is_safe(self, messages: list[dict[str, str]], sentence: str) -> bool:
        self.seen.append(("safe", messages, sentence))
        return self.safe

    async def stream_claude(self, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        self.seen.append(("claude", messages))
        chunks = self.whole if prompts.WHOLE_ANSWER in messages[-1]["content"] else self.rest
        await asyncio.sleep(self.claude_delay)
        for chunk in chunks:
            yield chunk


async def run_new(script: Script, turns: list[tuple[str, str]], capped: bool) -> tuple:
    fake = SimpleNamespace(
        write_opening=script.write_opening,
        is_safe=script.is_safe,
        stream_claude=script.stream_claude,
        spending=SimpleNamespace(over_limit=lambda: capped),
    )
    notes: dict[str, Any] = {}
    said = [text async for text in reply.speak(fake, turns, notes)]
    return said, notes, script.seen


async def run_old(
    live: Live, monkeypatch: pytest.MonkeyPatch, script: Script, turns: list, capped: bool
) -> tuple:
    old = live["brain_old"]
    monkeypatch.setattr(old, "opening", lambda h, m: script.write_opening(m))
    monkeypatch.setattr(old, "safe", lambda h, m, said: script.is_safe(m, said))
    monkeypatch.setattr(old, "claude", lambda c, m: script.stream_claude(m))
    monkeypatch.setattr(old.cost, "over", lambda: capped)
    note: dict[str, Any] = {}
    said = [text async for text in old.speak(None, turns, object(), note)]
    return said, note, script.seen


def comparable(notes: dict[str, Any]) -> dict[str, Any]:
    """The live notes kept the held sentence; the new ones only say whether there was one."""
    out = {key: value for key, value in notes.items() if not key.endswith("_ms")}
    if "held" in out:
        out["held"] = bool(out["held"])
    out["fixed"] = notes.get("first_ms") == 1
    return out


async def compare(live: Live, monkeypatch, script_args: dict, turns: list, capped=False) -> list:
    new = await run_new(Script(**script_args), turns, capped)
    old = await run_old(live, monkeypatch, Script(**script_args), turns, capped)
    assert new[0] == old[0], turns
    assert comparable(new[1]) == comparable(old[1]), turns
    assert new[2] == old[2], turns  # the models were asked the same things
    return new[0]


async def test_fixed_lines_and_quick_replies_match(live: Live, monkeypatch) -> None:
    chance = random.Random(5)
    scripts = [
        {},
        {"rest": ("It was June. ", "Long story.")},
        {"rest": ("DO",)},
        {"safe": False},
        {"opening": ""},
        {"whole": ("From what I have, it was June. ", "Okay?")},
        {"whole": ("Ask him that one. ", "But cricket was fun. ", "And you?")},
        {"opening_error": ValueError("bad json")},
    ]
    for _ in range(300):
        turns = random_turns(chance)
        turns.append(("user", chance.choice(CALLER_LINES)))
        await compare(live, monkeypatch, chance.choice(scripts), turns)


async def test_spent_for_today_matches(live: Live, monkeypatch) -> None:
    said = await compare(live, monkeypatch, {}, [("user", "Hi")], capped=True)
    assert "".join(said) == fixed_lines.SPENT_FOR_TODAY


@pytest.mark.parametrize(
    "script_args",
    [
        {"opening_delay": 1.0},  # opening too slow: Claude alone
        {"opening": "", "claude_delay": 1.0},  # Claude slow: a small sound first
        {"opening": "", "claude_delay": 1.0, "whole": ("Hmm, ", "okay. So it was June, really.")},
        {"opening": "", "claude_delay": 1.0, "whole": ("Okay.",)},
        {"opening": "", "claude_delay": 1.0, "whole": ()},
    ],
)
async def test_slow_models_match(live: Live, monkeypatch, script_args: dict) -> None:
    await compare(live, monkeypatch, script_args, [("user", "So what's Signal?")])


async def test_a_goodbye_waits_without_a_sound(live: Live, monkeypatch) -> None:
    said = await compare(
        live, monkeypatch, {"opening": "", "claude_delay": 1.0}, [("user", "Okay bye!")]
    )
    assert said[0] not in reply.SOUNDS
