
from datetime import date, time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from services.sync_pulse import get_recommendations


router = APIRouter(
    prefix="/api/sync-pulse",
    tags=["SyncPulse"]
)


@router.get("/recommendations")
def recommend_delivery_slots(
    student_id: int,
    restaurant_id: int,
    delivery_date: date,
    preferred_time: time = time(12, 30),
    db: Session = Depends(get_db)
):

    try:

        return get_recommendations(
            db=db,
            student_id=student_id,
            restaurant_id=restaurant_id,
            delivery_date=delivery_date,
            preferred_time=preferred_time
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
