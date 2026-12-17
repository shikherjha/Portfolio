"""What Claude costs, answer by answer, and the daily limit on it.

`python -m app.costs` prints a summary.
"""

import os
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from app.config import Settings
from app.database import Database, day_of

# Claude Haiku 5.5, US dollars per million tokens (prompts under 100K tokens; ours is about 7K).
PRICE_INPUT = 0.10
PRICE_CACHE_WRITE = 0.125
PRICE_CACHE_READ = 0.01
PRICE_OUTPUT = 0.50


class Spending:
    def __init__(
        self,
        database: Database,
        cap_usd: float,
        timezone: ZoneInfo,
        now: Callable[[], float] = time.time,
    ) -> None:
        self._database = database
        self._cap_usd = cap_usd
        self._timezone = timezone
        self._now = now

    @classmethod
    def from_settings(cls, settings: Settings) -> "Spending":
        database = Database(settings.database_path)
        return cls(database, settings.daily_cap_usd, settings.timezone)

    def record(self, usage: Any) -> float:
        """Store the token counts of one finished answer. `usage` is the Anthropic usage object."""
        tokens_in = usage.input_tokens or 0
        cache_write = getattr(usage, "cache_creation_input_tokens", 0) or 0
        cache_read = getattr(usage, "cache_read_input_tokens", 0) or 0
        tokens_out = usage.output_tokens or 0
        usd = (
            tokens_in * PRICE_INPUT
            + cache_write * PRICE_CACHE_WRITE
            + cache_read * PRICE_CACHE_READ
            + tokens_out * PRICE_OUTPUT
        ) / 1e6
        now = self._now()
        row = (now, self._day(now), tokens_in, cache_write, cache_read, tokens_out, usd)
        with self._database.transaction() as connection:
            connection.execute(
                "INSERT INTO spending (at, day, input_tokens, cache_write_tokens,"
                " cache_read_tokens, output_tokens, usd) VALUES (?, ?, ?, ?, ?, ?, ?)",
                row,
            )
        return usd

    def today(self) -> float:
        query = "SELECT COALESCE(SUM(usd), 0) FROM spending WHERE day = ?"
        return self._database.read(query, (self._day(self._now()),))[0][0]

    def over_limit(self) -> bool:
        return self.today() >= self._cap_usd

    def by_day(self) -> list[tuple[str, int, float]]:
        query = "SELECT day, COUNT(*), SUM(usd) FROM spending GROUP BY day ORDER BY day"
        return self._database.read(query)

    def _day(self, moment: float) -> str:
        return day_of(moment, self._timezone)


def print_summary(spending: Spending, cap_usd: float) -> None:
    days = spending.by_day()
    print(f"{'day':12}{'answers':>8}{'cost':>9}")
    for day, answers, usd in days:
        print(f"{day:12}{answers:>8}{f'${usd:.2f}':>9}")
    total = sum(usd for _, _, usd in days)
    print(f"\nall time ${total:.2f} | today ${spending.today():.2f} of the ${cap_usd:.2f} limit")


def main() -> None:
    # Reads only what it needs, so the summary also works on a copy of the file without any keys.
    path = Path(os.environ.get("DATABASE_PATH") or "/data/calls.sqlite")
    cap_usd = float(os.environ.get("DAILY_CAP_USD") or 2)
    timezone = ZoneInfo(os.environ.get("DAY_TIMEZONE") or "Asia/Kolkata")
    if not path.exists():
        raise SystemExit("No costs yet: the database file does not exist.")
    print_summary(Spending(Database(path), cap_usd, timezone), cap_usd)


if __name__ == "__main__":
    main()
