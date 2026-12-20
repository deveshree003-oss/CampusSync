import json

from sqlalchemy import select

from database import SessionLocal
from models import Campus

from services.delivery_slots import (
    ensure_delivery_slots
)


def refresh_all_campuses():

    db = SessionLocal()

    try:

        campus_ids = db.scalars(
            select(Campus.id)
            .where(
                Campus.is_active.is_(True)
            )
            .order_by(Campus.id)
        ).all()

        results = []

        for campus_id in campus_ids:

            result = ensure_delivery_slots(
                db=db,
                campus_id=campus_id,
                days=7
            )

            results.append(result)

        db.commit()

        print(
            json.dumps(
                {
                    "status": "success",
                    "campuses_processed": len(
                        campus_ids
                    ),
                    "results": results
                },
                indent=4
            )
        )

    except Exception:

        db.rollback()
        raise

    finally:

        db.close()


if __name__ == "__main__":
    refresh_all_campuses()