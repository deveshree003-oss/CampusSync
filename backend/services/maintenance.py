import asyncio
import logging

from sqlalchemy import select

from database import SessionLocal
from models import Campus
from services.delivery_slots import ensure_delivery_slots


logger = logging.getLogger("uvicorn.error")

REFRESH_INTERVAL_SECONDS = 3600


def refresh_delivery_windows():

    db = SessionLocal()

    try:
        campus_ids = db.scalars(
            select(Campus.id)
            .where(Campus.is_active.is_(True))
            .order_by(Campus.id)
        ).all()

        total_created = 0

        for campus_id in campus_ids:

            result = ensure_delivery_slots(
                db=db,
                campus_id=campus_id,
                days=7
            )

            total_created += result["created_slots"]

        db.commit()

        logger.info(
            "Delivery maintenance complete: "
            "%s campuses, %s new slots",
            len(campus_ids),
            total_created
        )

    except Exception:

        db.rollback()
        raise

    finally:

        db.close()


async def delivery_maintenance_loop():

    while True:

        await asyncio.sleep(
            REFRESH_INTERVAL_SECONDS
        )

        try:

            await asyncio.to_thread(
                refresh_delivery_windows
            )

        except Exception:

            logger.exception(
                "Delivery maintenance failed"
            )