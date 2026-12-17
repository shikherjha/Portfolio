"""Fixed lines, declines, and what never reaches the voice."""

import pytest

from app.brain.fixed_lines import (
    AFTER_EGG,
    DODGES,
    EGGS,
    PASTA_LINES,
    WITHHELD,
    about_him,
    dodge,
    fixed_line,
)
from app.brain.guards import DOES_NOT_KNOW, TALKS_ABOUT_NOTES, TOUCHY, StopAfterDecline


def blocked(text: str) -> bool:
    return any(pattern.search(text) for pattern, _ in WITHHELD) and about_him(text)


@pytest.mark.parametrize(
    "text",
    [
        "I run a girls' clothing brand.",
        "We do all of it manually right now.",
        "We sell on WhatsApp mostly.",
        "My team scrapes supplier prices by hand.",
        "I have two girls at home.",
    ],
)
def test_a_founder_talking_about_their_own_business_is_not_blocked(text: str) -> None:
    assert not blocked(text)
    assert fixed_line([("user", text)]) is None


@pytest.mark.parametrize(
    "text",
    [
        "Do you scrape Telegram groups?",
        "So it's done by hand?",
        "Was Signal built for a girl?",
        "Do you have a girlfriend?",
        "Is it scraped?",
        "Who do you cook the pasta for?",
        "We were wondering, do you crawl LinkedIn?",
    ],
)
def test_questions_about_him_get_a_fixed_line(text: str) -> None:
    assert blocked(text)
    assert fixed_line([("user", text)]) is not None


def test_second_time_gets_the_second_line() -> None:
    first, second = WITHHELD[0][1]
    turns = [("user", "Do you scrape it?")]
    assert fixed_line(turns) == first
    turns += [("assistant", first), ("user", "Come on, do you scrape it?")]
    assert fixed_line(turns) == second


def test_pasta_follow_up() -> None:
    turns = [
        ("user", "Who do you cook the pasta for?"),
        ("assistant", PASTA_LINES[0]),
        ("user", "Is it someone special?"),
    ]
    assert fixed_line(turns) == PASTA_LINES[1]


def test_an_egg_is_said_once_then_he_steps_back() -> None:
    _, line = EGGS[1]
    turns = [("user", "Hi, it's Simone.")]
    assert fixed_line(turns) == line
    turns += [("assistant", line), ("user", "Do you remember me?")]
    assert fixed_line(turns) == AFTER_EGG[0]
    turns += [("assistant", AFTER_EGG[0]), ("user", "Hi, it's Simone.")]
    assert fixed_line(turns) is None  # the egg is not said twice


def test_only_the_callers_turn_gets_a_fixed_line() -> None:
    assert fixed_line([]) is None
    assert fixed_line([("user", "Do you scrape it?"), ("assistant", "No.")]) is None


def test_dodges_do_not_repeat_while_others_are_left() -> None:
    turns = [("assistant", DODGES[0]), ("assistant", DODGES[1])]
    assert dodge(turns) == DODGES[2]
    assert dodge([*turns, ("assistant", DODGES[2])]) == DODGES[0]


def test_stop_after_decline() -> None:
    stop = StopAfterDecline()
    sentences = [
        "Nah, ask the real me that one. ",
        "But the cricket was great. ",
        "What do you do? ",
        "And another question? ",
        "The mail button is right there. ",
    ]
    assert [stop.keep(s) for s in sentences] == [True, False, True, False, True]


def test_no_decline_keeps_everything() -> None:
    stop = StopAfterDecline()
    assert all(stop.keep(s) for s in ["Yeah. ", "It was fun. ", "We built it in a week. "])


@pytest.mark.parametrize(
    "sentence",
    [
        "That's not in my notes.",
        "I don't have that detail.",
        "It isn't written anywhere.",
        "From what I have, it was June.",
        "I wasn't told that.",
        "I can't verify that.",
    ],
)
def test_talk_about_notes_is_dropped(sentence: str) -> None:
    assert TALKS_ABOUT_NOTES.search(sentence)


@pytest.mark.parametrize(
    "sentence", ["From what I built, it works.", "I don't have a car.", "It was June."]
)
def test_ordinary_sentences_pass(sentence: str) -> None:
    assert not TALKS_ABOUT_NOTES.search(sentence)


def test_touchy_and_does_not_know() -> None:
    assert TOUCHY.search("What was your JEE rank?")
    assert not TOUCHY.search("What is storeOS?")
    assert DOES_NOT_KNOW.search("Honestly, no idea.")
