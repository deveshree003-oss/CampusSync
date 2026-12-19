
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from schemas import PooledOrderRequest

from services.sync_circles import place_pooled_order


router = APIRouter(
    prefix="/api/orders",
    tags=["Orders"]
)


@router.post("/individual", status_code=201)
def create_individual_order(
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
            ],
            individual=True
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
