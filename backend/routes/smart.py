from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from decimal import Decimal

from database import get_db

from services.sync_smart import compare_options
from services.sync_budget import analyse_budget


router = APIRouter(
    prefix="/api",
    tags=["SyncSmart & SyncBudget"]
)


@router.get("/sync-smart/compare")
def compare_order_options(
    student_id: int,
    restaurant_id: int,
    menu_item_id: int,
    delivery_slot_id: int,
    quantity: int = Query(1, gt=0, le=20),
    db: Session = Depends(get_db)
):

    try:

        return compare_options(
            db,
            student_id,
            restaurant_id,
            menu_item_id,
            quantity,
            delivery_slot_id
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.get("/sync-budget/analysis")
def budget_analysis(
    student_id: int,
    monthly_budget: Decimal = Query(3000, gt=0),
    db: Session = Depends(get_db)
):

    try:

        return analyse_budget(
            db,
            student_id,
            monthly_budget
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )