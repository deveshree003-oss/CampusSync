from sqlalchemy import select, delete

from models import Student, TimetableSlot

from services.sync_pulse import overlaps


ALLOWED_SLOT_TYPES = {
    "class",
    "lecture",
    "lab",
    "practical",
    "break",
    "free",
    "lunch"
}


def save_timetable(db, student_id, entries):

    try:

        student = db.scalars(
            select(Student)
            .where(Student.id == student_id)
            .with_for_update()
        ).first()

        if not student:
            raise ValueError("Student not found")

        for entry in entries:

            if entry.slot_type.lower() not in ALLOWED_SLOT_TYPES:

                raise ValueError(
                    f"Invalid slot type: {entry.slot_type}"
                )

        # Validate overlapping timetable entries.

        for index, first in enumerate(entries):

            for second in entries[index + 1:]:

                if first.day_of_week != second.day_of_week:
                    continue

                if overlaps(
                    first.start_time,
                    first.end_time,
                    second.start_time,
                    second.end_time
                ):

                    raise ValueError(
                        "Overlapping timetable entries detected"
                    )

        # Replace the old timetable only after
        # the new timetable passes validation.

        db.execute(
            delete(TimetableSlot).where(
                TimetableSlot.student_id == student_id
            )
        )

        for entry in entries:

            slot = TimetableSlot(
                student_id=student_id,
                day_of_week=entry.day_of_week,
                subject=entry.subject,
                start_time=entry.start_time,
                end_time=entry.end_time,
                slot_type=entry.slot_type.lower()
            )

            db.add(slot)

        db.commit()

        return {
            "module": "SyncScan",
            "student_id": student_id,
            "message": "Timetable saved successfully",
            "total_entries": len(entries)
        }

    except Exception:

        db.rollback()
        raise


def get_timetable(db, student_id):

    if not db.get(Student, student_id):
        raise ValueError("Student not found")

    slots = db.scalars(
        select(TimetableSlot)
        .where(
            TimetableSlot.student_id == student_id
        )
        .order_by(
            TimetableSlot.day_of_week,
            TimetableSlot.start_time
        )
    ).all()

    return {
        "module": "SyncScan",
        "student_id": student_id,
        "total_entries": len(slots),
        "entries": [
            {
                "slot_id": slot.id,
                "day_of_week": slot.day_of_week,
                "subject": slot.subject,
                "start_time": slot.start_time.isoformat(),
                "end_time": slot.end_time.isoformat(),
                "slot_type": slot.slot_type
            }
            for slot in slots
        ]
    }