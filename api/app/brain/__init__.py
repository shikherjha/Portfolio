"""The talking model, in two halves.

A fast one (Sarvam, about 0.13 s to its first word) says the opening sentence. While that is being
spoken, a careful one (Claude) writes the rest and holds the facts. Claude can carry a turn alone.

models.py       talks to the two models
prompts.py      the texts they are given
guards.py       what must not reach the voice
fixed_lines.py  answers that need no model
reply.py        puts one reply together
"""
