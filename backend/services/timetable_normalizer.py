
import re

from schemas import TimetableEntry


DAYS = {
    "mon": 0, "monday": 0,
    "tue": 1, "tues": 1, "tuesday": 1,
    "wed": 2, "wednesday": 2,
    "thu": 3, "thur": 3, "thurs": 3, "thursday": 3,
    "fri": 4, "friday": 4,
    "sat": 5, "saturday": 5,
    "sun": 6, "sunday": 6,
}


def normalize_day(value):
    if type(value) is int and 0 <= value <= 6:
        return value

    text = str(value).strip().lower().rstrip(".")

    if text not in DAYS:
        raise ValueError(f"Unrecognized weekday: {value}")

    return DAYS[text]


def normalize_time(value):
    text = str(value).strip().upper()
    text = text.replace(".", ":")
    text = text.replace("A:M:", "AM")
    text = text.replace("P:M:", "PM")

    match = re.fullmatch(
        r"(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?",
        text
    )

    if not match:
        raise ValueError(f"Invalid time: {value}")

    hour = int(match.group(1))
    minute = int(match.group(2))
    second = int(match.group(3) or 0)
    suffix = match.group(4)

    if suffix:
        if not 1 <= hour <= 12:
            raise ValueError(f"Invalid 12-hour time: {value}")

        hour = hour % 12

        if suffix == "PM":
            hour += 12

    if not (
        0 <= hour <= 23
        and 0 <= minute <= 59
        and 0 <= second <= 59
    ):
        raise ValueError(f"Invalid time: {value}")

    return f"{hour:02d}:{minute:02d}:{second:02d}"


def normalize_slot_type(value, subject):
    slot = str(value or "").strip().lower()
    text = subject.strip().lower()

    if slot == "lunch" or text in {
        "lunch", "lunch break", "lunch recess"
    }:
        return "lunch"

    if slot in {"break", "recess", "interval"}:
        return "break"

    if text in {"break", "recess", "short break"}:
        return "break"

    if slot in {"free", "free period", "off"}:
        return "free"

    if text in {"free", "free period", "off"}:
        return "free"

    if slot in {"lab", "laboratory", "practical"}:
        return "lab"

    if re.search(r"\b(lab|laboratory|practical)\b", text):
        return "lab"

    if slot in {"class", "lecture", "theory", "tutorial"}:
        return "class"

    raise ValueError(f"Unrecognized slot type: {value}")


def normalize_timetable(raw_entries):
    if not isinstance(raw_entries, list) or not raw_entries:
        raise ValueError("No timetable entries were extracted")

    entries = []
    seen = set()

    for raw in raw_entries:
        if not isinstance(raw, dict):
            raise ValueError("Invalid extracted entry")

        if not isinstance(raw.get("subject"), str):
            raise ValueError("Missing subject")

        subject = " ".join(raw["subject"].split())

        entry = TimetableEntry(
            day_of_week=normalize_day(raw.get("day")),
            subject=subject,
            start_time=normalize_time(raw.get("start_time")),
            end_time=normalize_time(raw.get("end_time")),
            slot_type=normalize_slot_type(
                raw.get("slot_type"),
                subject
            )
        )

        key = (
            entry.day_of_week,
            entry.subject.casefold(),
            entry.start_time,
            entry.end_time,
            entry.slot_type
        )

        if key in seen:
            continue

        seen.add(key)
        entries.append(entry)

    if not entries or len(entries) > 100:
        raise ValueError(
            "Timetable must contain between 1 and 100 entries"
        )

    entries.sort(
        key=lambda entry: (
            entry.day_of_week,
            entry.start_time,
            entry.end_time
        )
    )

    for first, second in zip(entries, entries[1:]):
        if first.day_of_week != second.day_of_week:
            continue

        if second.start_time < first.end_time:
            raise ValueError(
                f"Overlapping entries on day "
                f"{first.day_of_week}: "
                f"{first.subject} and {second.subject}"
            )

    return entries
