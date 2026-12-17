"""Keeps what people say out of the logs."""

import logging

# The names LiveKit uses when it attaches spoken words to a log line.
WORD_FIELDS = ("user_input", "transcript", "user_transcript", "text")


class NoWordsFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        for name in WORD_FIELDS:
            if name in record.__dict__:
                record.__dict__[name] = "[not logged]"
        return True


def keep_words_out_of_logs() -> None:
    # On the handlers, not the logger: a logger's filter does not see lines from other loggers.
    for handler in logging.getLogger().handlers:
        handler.addFilter(NoWordsFilter())
