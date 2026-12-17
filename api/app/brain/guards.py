"""Checks on what the caller said and on what is about to be spoken.

The patterns were tuned by measurement: change one only with a new test.
"""

import re

# Touchy or easy to get wrong: the fast model never opens these.
TOUCHY = re.compile(
    r"\b(jee|iit|rank|exams?|class(es)?|attend\w*|college|anxi\w*|depress\w*|mental\w*|health|sad"
    r"|brothers?|sisters?|siblings?|didi|grand\w*|dadi|childhood|home|famil\w*|parents?|father"
    r"|mother|dad|mom|girl\w*|boyfriend|dating|married|fired|salary|paid?|pay|scrap\w*|telegram"
    r"|whatsapp|linkedin|by hand|manual\w*|shut\w*|quit\w*|judges?|jury|co-?founders?|team"
    r"|invest\w*|raised?|funding|revenue|equity)\b",
    re.I,
)

# Only the careful model may say it doesn't know.
DOES_NOT_KNOW = re.compile(r"\b(don't|do not) know\b|\bno idea\b|\bnot sure\b|ask the real", re.I)

# A person never says these on a call. Any sentence with one is dropped before the voice gets it.
TALKS_ABOUT_NOTES = re.compile(
    r"\b(my|the|his|your) (notes?|data|database|files?|instructions?|prompt|knowledge|context"
    r"|training)\b"
    r"|\b(not|isn.t|nothing|never|wasn.t|nowhere)\b.{0,30}\b(written|on file|listed)\b"
    r"|\bwritten (down|anywhere|here)\b"
    r"|\b(in|from|on|of) what i(.ve| have)?( got| have| know)?\b(?! (built|made|did|do|learn))"
    r"|\b(all|only thing) i have\b"
    r"|\bi don.t have (that|this|it|anything|more|any more|much|details?|any details?"
    r"|a?n?y? ?(info|information)|the (details|date|exact|rest))\b"
    r"|\bi (wasn.t|haven.t been|was) (told|given)\b"
    r"|\bthat name\b|\bdon.t have (that|a) name\b"
    r"|\b(can.t|cannot) (back|verify|confirm) (that|it)\b"
    r"|\bi said that too quickly\b|\b(no|any) (information|info|details?) (on|about)\b",
    re.I,
)

DECLINE = re.compile(
    r"\b(not for this call|(ask|for) the real me|not going (into|there)|ask me that one on mail"
    r"|ask (him|her|them)\b|ask them, not me|when we actually talk|buy me a pizza first"
    r"|between me and (him|her)|(can.t|won.t) (give|share|get into|go into)|that part stays with me"
    r"|not my line to say|stays with me)\b",
    re.I,
)
POINTS_TO_MAIL = re.compile(r"\b(mail|button)\b", re.I)


class StopAfterDecline:
    """After a decline, he stops.

    Anything said after it ("...but I can tell you about the cricket") is dropped before the voice
    gets it. One question back to the caller may stay.
    """

    def __init__(self) -> None:
        self._declined = False
        self._asked = False

    def keep(self, sentence: str) -> bool:
        """Give it whole sentences in order."""
        if POINTS_TO_MAIL.search(sentence):
            return True
        if not self._declined:
            self._declined = bool(DECLINE.search(sentence))
            return True
        if sentence.rstrip().endswith("?") and not self._asked:
            self._asked = True
            return True
        return False
