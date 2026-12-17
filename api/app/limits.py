"""Who may call: so many a day, so many per person, so many at once. Survives restarts."""

import hashlib
import hmac
import sqlite3
import time
import uuid
from collections.abc import Callable

from app.config import Settings
from app.database import Database, day_of

KEEP_ROWS_SECONDS = 2 * 24 * 60 * 60


class CallLimits:
    def __init__(
        self, database: Database, settings: Settings, now: Callable[[], float] = time.time
    ) -> None:
        self._database = database
        self._settings = settings
        self._now = now

    def start_call(self, ip: str) -> str | None:
        """Count a new call and return its room name, or None when a limit is reached."""
        now = self._now()
        day = day_of(now, self._settings.timezone)
        person = self._person(ip, day)
        with self._database.transaction() as connection:
            _delete_old(connection, now)
            if not self._has_space(connection, now, day, person):
                return None
            room = "portfolio-" + uuid.uuid4().hex[:12]
            connection.execute(
                "INSERT INTO calls (room, day, person, started_at) VALUES (?, ?, ?, ?)",
                (room, day, person, now),
            )
        return room

    def end_call(self, room: str) -> None:
        """Frees a place among the calls at once. The call still counts for the day.

        Only the worker calls this, when its call is over. A browser saying "end" would let a script
        start and "end" calls over and over while the rooms and agents kept running."""
        with self._database.transaction() as connection:
            connection.execute("UPDATE calls SET ended = 1 WHERE room = ?", (room,))

    def is_open(self, room: str) -> bool:
        """True for a room handed out by /call that has not ended yet. A token used a second time,
        after its call ended, would otherwise start a new call without going through the limits."""
        rows = self._database.read("SELECT ended FROM calls WHERE room = ?", (room,))
        return bool(rows) and rows[0][0] == 0

    def delete_old(self) -> None:
        with self._database.transaction() as connection:
            _delete_old(connection, self._now())

    def _has_space(self, connection: sqlite3.Connection, now: float, day: str, person: str) -> bool:
        limits = self._settings
        today = _count(connection, "day = ?", day)
        by_person = _count(connection, "day = ? AND person = ?", day, person)
        # A browser that vanished never says "end", so a call stops counting after the longest one.
        oldest_live = now - limits.longest_call_seconds
        live = _count(connection, "ended = 0 AND started_at >= ?", oldest_live)
        return (
            today < limits.calls_per_day
            and by_person < limits.calls_per_person
            and live < limits.calls_at_once
        )

    def _person(self, ip: str, day: str) -> str:
        """A key that counts one person for one day and can't be followed to the next."""
        key = self._settings.person_salt.encode()
        return hmac.new(key, f"{day}|{ip}".encode(), hashlib.sha256).hexdigest()


def _count(connection: sqlite3.Connection, condition: str, *values: object) -> int:
    # `condition` is always one of the fixed texts above, never something a caller sent.
    return connection.execute(f"SELECT COUNT(*) FROM calls WHERE {condition}", values).fetchone()[0]


def _delete_old(connection: sqlite3.Connection, now: float) -> None:
    connection.execute("DELETE FROM calls WHERE started_at < ?", (now - KEEP_ROWS_SECONDS,))
