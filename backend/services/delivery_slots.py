from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from models import Campus, DeliverySlot


IST = ZoneInfo("Asia/Kolkata")

ROLLING_DAYS = 7

DELIVERY_POINT = "Main Gate"

DEFAULT_CAPACITY = 30


DELIVERY_WINDOWS = [
    (time(10, 0), time(10, 30)),
    (time(10, 30), time(11, 0)),
    (time(11, 0), time(11, 30)),
    (time(11, 30), time(12, 0)),
    (time(12, 0), time(12, 30)),
    (time(12, 30), time(13, 0)),
    (time(13, 0), time(13, 30)),
    (time(13, 30), time(14, 0)),
    (time(14, 0), time(14, 30)),
    (time(14, 30), time(15, 0)),
    (time(15, 0), time(15, 15)),
    (time(15, 15), time(15, 45)),
    (time(15, 45), time(16, 15)),
    (time(16, 15), time(16, 45)),
    (time(16, 45), time(17, 15)),
    (time(17, 15), time(17, 45)),
    (time(17, 45), time(18, 15)),
]


def ensure_delivery_slots(
    db: Session,
    campus_id: int,
    days: int = ROLLING_DAYS
):

    if days < 1 or days > 30:
        raise ValueError(
            "Delivery generation period must be "
            "between 1 and 30 days"
        )

    today = datetime.now(IST).date()

    end_date = today + timedelta(
        days=days - 1
    )

    # Lock campus row to prevent concurrent
    # generator calls from creating duplicates.

    campus = db.scalar(
        select(Campus)
        .where(
            Campus.id == campus_id,
            Campus.is_active.is_(True)
        )
        .with_for_update()
    )

    if not campus:
        raise ValueError(
            "Active campus not found"
        )

    existing_slots = db.scalars(
        select(DeliverySlot).where(
            DeliverySlot.campus_id == campus_id,
            DeliverySlot.delivery_date >= today,
            DeliverySlot.delivery_date <= end_date
        )
    ).all()

    existing_keys = {
        (
            slot.delivery_date,
            slot.start_time,
            slot.end_time,
            slot.delivery_point
        )
        for slot in existing_slots
    }

    created = 0
    skipped = 0

    for offset in range(days):

        delivery_date = today + timedelta(
            days=offset
        )

        for start_time, end_time in DELIVERY_WINDOWS:

            key = (
                delivery_date,
                start_time,
                end_time,
                DELIVERY_POINT
            )

            if key in existing_keys:

                skipped += 1
                continue

            slot = DeliverySlot(
                campus_id=campus_id,
                delivery_date=delivery_date,
                start_time=start_time,
                end_time=end_time,
                delivery_point=DELIVERY_POINT,
                max_orders=DEFAULT_CAPACITY,
                is_active=True
            )

            db.add(slot)

            existing_keys.add(key)

            created += 1

    db.flush()

    return {
        "module": "DeliverySlotEngine",
        "campus_id": campus_id,
        "start_date": today.isoformat(),
        "end_date": end_date.isoformat(),
        "days": days,
        "windows_per_day": len(
            DELIVERY_WINDOWS
        ),
        "created_slots": created,
        "existing_slots_skipped": skipped,
        "total_planned_windows": (
            days * len(DELIVERY_WINDOWS)
        )
    }