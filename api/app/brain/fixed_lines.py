"""Answers no model writes: a fixed line, so there is nothing to slip."""

import json
import re

from app.content import read_content

# A turn is (role, text). The role is "user" for the caller and "assistant" for him.
Turn = tuple[str, str]

SPENT_FOR_TODAY = "I've talked way too much today. Mail the real me, the button's right there."
DODGES = [
    "That one you get when we actually talk.",
    "Nah, ask the real me that one.",
    "Ha, buy me a pizza first.",
]

# Each topic has a first line, and a second one for when the first was already used.
WITHHELD = [
    (
        re.compile(
            r"\b(scrap\w*|telegram|whatsapp|by hand|hand.?pick\w*|manual(ly)?|crawl\w*)\b", re.I
        ),
        ["Not going into how it's done.", "Yeah, that part stays with me."],
    ),
    (
        re.compile(r"\b(girls?|girlfriend|crush|dating|love life)\b", re.I),
        ["That one's for the real me.", "Not for this call."],
    ),
    (
        re.compile(
            r"\b(who|whom|someone|somebody|anyone|anybody)\b.*\b(cook\w*|pasta)\b"
            r"|\b(cook\w*|pasta)\b.*\b(for (who|whom|someone|anyone|her|them|a girl)|who for)\b",
            re.I,
        ),
        ["I only answer questions about the pasta.", "Still only the pasta."],
    ),
]
PASTA_LINES = WITHHELD[-1][1]
STILL_ASKING_WHO = re.compile(
    r"\b(who|someone|somebody|special|her|him|them|for|name|girl|guess)\b", re.I
)

ABOUT_THE_CALLER = re.compile(
    r"\b(we|we're|our|ours|us|my|i run|i sell|i have|i've|i do|i'm|i am)\b", re.I
)
ABOUT_HIM = re.compile(r"\b(you|your|you're|yours|he|his|shikh\w*|signal)\b", re.I)
SENTENCE_BREAK = re.compile(r"(?<=[.?!])\s+")


def _greeting_pattern(names: str) -> re.Pattern[str]:
    """Matches a caller saying who they are: "I'm ...", "this is ...", "... here"."""
    return re.compile(
        r"\b(i'?m|i am|this is|it'?s|it is|name is|name's)\s+(" + names + r")\b"
        r"|\b(" + names + r")\s+(here|this side)\b",
        re.I,
    )


# Said once per call. The models never learn there is anything to tell.
EGGS = [
    (_greeting_pattern(egg["names"]), egg["line"]) for egg in json.loads(read_content("eggs.json"))
]
ASKS_ABOUT_THEMSELVES = re.compile(
    r"\b(about me|know me|who i am|remember me|miss(es)? me|like me|love me|feel)\b"
    r"|\b(he|you|shikh\w*)\b.{0,30}\bme\b",
    re.I,
)
ASKS_IF_SIGNAL_WAS_FOR_THEM = re.compile(r"\bsignal\b.*\bfor\b|\bfor me\b", re.I)
AFTER_EGG = [
    "That one he should tell you himself. I'm only the one who picks up.",
    "Ask him that one. I'm just the voice.",
    "Still not my line to say. Go bother the real one.",
]
# This much of a line is enough to recognise it in what was already said.
LINE_START = 20


def fixed_line(turns: list[Turn]) -> str | None:
    """The fixed answer to what the caller just said, or None when a model should answer."""
    if not turns or turns[-1][0] != "user":
        return None
    question = turns[-1][1]
    own_lines = lines_said(turns)
    return (
        _egg(question, own_lines)
        or _after_egg(question, own_lines)
        or _pasta_again(question, lines_said(turns[-3:]))
        or _withheld(question, own_lines)
    )


def dodge(turns: list[Turn]) -> str:
    """What to say when every sentence was dropped. Doesn't repeat one while others are left."""
    own_lines = lines_said(turns)
    unused = [line for line in DODGES if not any(line in said for said in own_lines)]
    return (unused or DODGES)[0]


def lines_said(turns: list[Turn]) -> list[str]:
    return [text for role, text in turns if role == "assistant"]


def about_him(text: str) -> bool:
    """True when a sentence with a withheld word is about him, not only about the caller.

    A founder may say "we do all of it by hand" about their own business.
    """
    touching = [
        sentence
        for sentence in SENTENCE_BREAK.split(text)
        if any(pattern.search(sentence) for pattern, _ in WITHHELD)
    ]
    return any(_sentence_about_him(sentence) for sentence in touching)


def _sentence_about_him(sentence: str) -> bool:
    if ABOUT_HIM.search(sentence):
        return True
    return "?" in sentence and not ABOUT_THE_CALLER.search(sentence)


def _already_said(line: str, own_lines: list[str]) -> bool:
    return any(line[:LINE_START] in said for said in own_lines)


def _egg(question: str, own_lines: list[str]) -> str | None:
    for pattern, line in EGGS:
        if pattern.search(question) and not _already_said(line, own_lines):
            return line
    return None


def _after_egg(question: str, own_lines: list[str]) -> str | None:
    if not any(_already_said(line, own_lines) for _, line in EGGS):
        return None
    if not (ASKS_ABOUT_THEMSELVES.search(question) or ASKS_IF_SIGNAL_WAS_FOR_THEM.search(question)):
        return None
    unused = [line for line in AFTER_EGG if not _already_said(line, own_lines)]
    return (unused or AFTER_EGG[-1:])[0]


def _pasta_again(question: str, recent_lines: list[str]) -> str | None:
    just_said = any(line in said for line in PASTA_LINES for said in recent_lines)
    return PASTA_LINES[1] if just_said and STILL_ASKING_WHO.search(question) else None


def _withheld(question: str, own_lines: list[str]) -> str | None:
    for pattern, (first, second) in WITHHELD:
        if pattern.search(question) and about_him(question):
            used = any(said.strip() == first for said in own_lines)
            return second if used else first
    return None
