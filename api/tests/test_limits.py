from collections.abc import Callable
from types import SimpleNamespace

from app.config import Settings
from app.costs import Spending
from app.database import Database
from app.limits import CallLimits
from tests.conftest import Clock

ONE_DAY = 24 * 60 * 60


def limits_for(settings: Settings, clock: Clock) -> CallLimits:
    """A fresh object on the same file, as after a restart."""
    return CallLimits(Database(settings.database_path), settings, now=clock)


def start(limits: CallLimits, ip: str, times: int) -> list[str | None]:
    return [limits.start_call(ip) for _ in range(times)]


def test_per_day(make_settings: Callable[..., Settings], clock: Clock) -> None:
    settings = make_settings(CALLS_PER_DAY="4", CALLS_AT_ONCE="100", CALLS_PER_PERSON="100")
    limits = limits_for(settings, clock)
    rooms = [limits.start_call(f"198.51.100.{n}") for n in range(4)]
    assert all(room and room.startswith("portfolio-") for room in rooms)
    assert len(set(rooms)) == 4
    assert limits.start_call("198.51.100.99") is None


def test_per_person(make_settings: Callable[..., Settings], clock: Clock) -> None:
    settings = make_settings(CALLS_PER_PERSON="2", CALLS_AT_ONCE="100")
    limits = limits_for(settings, clock)
    assert None not in start(limits, "203.0.113.7", 2)
    assert limits.start_call("203.0.113.7") is None
    assert limits.start_call("203.0.113.8") is not None


def test_at_once_and_end(make_settings: Callable[..., Settings], clock: Clock) -> None:
    settings = make_settings(CALLS_AT_ONCE="2")
    limits = limits_for(settings, clock)
    first, second = start(limits, "203.0.113.7", 2)
    assert limits.start_call("203.0.113.8") is None
    assert first is not None
    limits.end_call(first)
    assert limits.start_call("203.0.113.8") is not None


def test_a_call_stops_counting_after_the_longest_call(
    make_settings: Callable[..., Settings], clock: Clock
) -> None:
    settings = make_settings(CALLS_AT_ONCE="1")
    limits = limits_for(settings, clock)
    assert limits.start_call("203.0.113.7") is not None
    clock.advance(330)
    assert limits.start_call("203.0.113.8") is None
    clock.advance(1)
    assert limits.start_call("203.0.113.8") is not None


def test_ending_does_not_give_back_the_day(
    make_settings: Callable[..., Settings], clock: Clock
) -> None:
    settings = make_settings(CALLS_PER_DAY="1")
    limits = limits_for(settings, clock)
    room = limits.start_call("203.0.113.7")
    assert room is not None
    limits.end_call(room)
    assert limits.start_call("203.0.113.7") is None


def test_day_rollover_at_midnight_in_india(
    make_settings: Callable[..., Settings], clock: Clock
) -> None:
    settings = make_settings(CALLS_PER_DAY="1", CALLS_PER_PERSON="1")
    limits = limits_for(settings, clock)
    clock.advance(12 * 60 * 60 - 60)  # 23:59 in India
    assert limits.start_call("203.0.113.7") is not None
    assert limits.start_call("203.0.113.7") is None
    clock.advance(30)  # 23:59:30, still the same day
    assert limits.start_call("203.0.113.8") is None
    clock.advance(400)  # just after midnight, and the earlier call is over
    assert limits.start_call("203.0.113.7") is not None


def test_limits_survive_a_restart(make_settings: Callable[..., Settings], clock: Clock) -> None:
    settings = make_settings(CALLS_PER_DAY="3", CALLS_AT_ONCE="2")
    assert None not in start(limits_for(settings, clock), "203.0.113.7", 2)
    after_restart = limits_for(settings, clock)
    assert after_restart.start_call("203.0.113.8") is None  # two still live
    clock.advance(331)
    assert after_restart.start_call("203.0.113.8") is not None
    assert limits_for(settings, clock).start_call("203.0.113.9") is None  # three today


def test_no_raw_address_is_stored(make_settings: Callable[..., Settings], clock: Clock) -> None:
    settings = make_settings()
    limits = limits_for(settings, clock)
    limits.start_call("203.0.113.77")
    limits.start_call("2001:db8::77")
    database = Database(settings.database_path)
    people = [row[0] for row in database.read("SELECT person FROM calls")]
    assert all(len(person) == 64 for person in people)
    folder = settings.database_path.parent
    for path in folder.iterdir():
        stored = path.read_bytes()
        assert b"203.0.113.77" not in stored
        assert b"2001:db8::77" not in stored


def test_the_same_person_gets_a_new_key_each_day(
    make_settings: Callable[..., Settings], clock: Clock
) -> None:
    settings = make_settings()
    limits = limits_for(settings, clock)
    limits.start_call("203.0.113.7")
    clock.advance(ONE_DAY)
    limits.start_call("203.0.113.7")
    people = Database(settings.database_path).read("SELECT person FROM calls")
    assert len({person for (person,) in people}) == 2


def test_rows_older_than_two_days_are_deleted(
    make_settings: Callable[..., Settings], clock: Clock
) -> None:
    settings = make_settings()
    limits = limits_for(settings, clock)
    limits.start_call("203.0.113.7")
    clock.advance(2 * ONE_DAY - 1)
    limits.delete_old()
    assert Database(settings.database_path).read("SELECT COUNT(*) FROM calls") == [(1,)]
    clock.advance(2)
    limits.delete_old()
    assert Database(settings.database_path).read("SELECT COUNT(*) FROM calls") == [(0,)]


def usage(tokens_in: int, tokens_out: int) -> SimpleNamespace:
    return SimpleNamespace(
        input_tokens=tokens_in,
        output_tokens=tokens_out,
        cache_creation_input_tokens=0,
        cache_read_input_tokens=0,
    )


def spending_for(settings: Settings, clock: Clock) -> Spending:
    return Spending(
        Database(settings.database_path), settings.daily_cap_usd, settings.timezone, clock
    )


def test_spend_cap_survives_a_restart_and_resets_next_day(
    make_settings: Callable[..., Settings], clock: Clock
) -> None:
    settings = make_settings("agent", DAILY_CAP_USD="0.0005")
    spending = spending_for(settings, clock)
    # 1,000 in at $0.10 and 1,000 out at $0.50 per million: $0.0006.
    assert round(spending.record(usage(1000, 1000)), 6) == 0.0006
    assert spending.over_limit()
    assert spending_for(settings, clock).over_limit()
    clock.advance(ONE_DAY)
    assert not spending_for(settings, clock).over_limit()


def test_cache_prices(make_settings: Callable[..., Settings], clock: Clock) -> None:
    spending = spending_for(make_settings("agent"), clock)
    cached = SimpleNamespace(
        input_tokens=0,
        output_tokens=0,
        cache_creation_input_tokens=1_000_000,
        cache_read_input_tokens=1_000_000,
    )
    assert round(spending.record(cached), 6) == 0.135
    assert round(spending.today(), 6) == 0.135


def test_only_a_handed_out_room_is_open(make_settings: Callable[..., Settings], clock: Clock) -> None:
    limits = limits_for(make_settings(), clock)
    room = limits.start_call("1.2.3.4")
    assert room and limits.is_open(room)
    assert not limits.is_open("portfolio-made-up")
    limits.end_call(room)
    assert not limits.is_open(room)
