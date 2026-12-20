
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query
)

from sqlalchemy.orm import Session
from decimal import Decimal

from database import get_db

from schemas import BudgetRequest

from services.sync_smart import compare_options

from services.sync_budget import (
    analyse_budget,
    save_student_budget,
    get_student_budget
)


router = APIRouter(
    prefix="/api",
    tags=["SyncSmart & SyncBudget"]
)


# ==========================================
# SYNCSMART
# ==========================================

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


# ==========================================
# SYNCBUDGET ANALYSIS
# ==========================================

@router.get("/sync-budget/analysis")
def budget_analysis(
    student_id: int,
    monthly_budget: Decimal | None = Query(
        None, gt=0
    ),
    db: Session = Depends(get_db)
):

    try:

        if monthly_budget is None:

            monthly_budget = get_student_budget(
                db,
                student_id
            )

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


# ==========================================
# SAVE MONTHLY BUDGET
# ==========================================

@router.post("/sync-budget/settings")
def update_budget(
    request: BudgetRequest,
    db: Session = Depends(get_db)
):

    try:

        return save_student_budget(
            db,
            request.student_id,
            request.monthly_limit
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==========================================
# FETCH MONTHLY BUDGET
# ==========================================

@router.get("/sync-budget/settings/{student_id}")
def budget_settings(
    student_id: int,
    db: Session = Depends(get_db)
):

    try:

        return {
            "module": "SyncBudget",
            "student_id": student_id,
            "monthly_budget": float(
                get_student_budget(db, student_id)
            )
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
