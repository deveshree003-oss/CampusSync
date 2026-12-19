
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db

from models import SyncCircle

from schemas import PooledOrderRequest
from schemas import CircleFinalizationRequest
from services.sync_circles import finalize_circle

from services.sync_circles import (
    place_pooled_order,
    list_active_circles,
    get_circle_summary
)


router = APIRouter(
    prefix="/api/sync-circles",
    tags=["SyncCircles"]
)


@router.get("/active")
def active_circles(
    campus_id: int = 1,
    db: Session = Depends(get_db)
):

    return list_active_circles(
        db,
        campus_id
    )


@router.post("/order", status_code=201)
def create_pooled_order(
    request: PooledOrderRequest,
    db: Session = Depends(get_db)
):

    try:

        return place_pooled_order(
            db=db,
            student_id=request.student_id,
            restaurant_id=request.restaurant_id,
            delivery_slot_id=request.delivery_slot_id,
            items=[
                item.model_dump()
                for item in request.items
            ]
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.get("/{circle_id}")
def circle_details(
    circle_id: int,
    db: Session = Depends(get_db)
):

    circle = db.get(
        SyncCircle,
        circle_id
    )

    if not circle:

        raise HTTPException(
            status_code=404,
            detail="Circle not found"
        )

    result = get_circle_summary(
        db,
        circle
    )

    result.pop("orders", None)

    return result

@router.post("/finalize")
def finalize_pooled_circle(
    request: CircleFinalizationRequest,
    db: Session = Depends(get_db)
):

    try:

        return finalize_circle(
            db,
            request.circle_id
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )