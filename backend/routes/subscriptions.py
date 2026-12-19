
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db

from schemas import SubscriptionPurchaseRequest

from services.sync_pass import (
    list_meal_plans,
    purchase_subscription,
    list_student_subscriptions
)

from services.sync_credits import get_wallet


router = APIRouter(
    prefix="/api",
    tags=["SyncPass & SyncCredits"]
)


@router.get("/sync-pass/plans")
def available_plans(
    campus_id: int = 1,
    db: Session = Depends(get_db)
):

    return list_meal_plans(db, campus_id)


@router.post("/sync-pass/purchase", status_code=201)
def purchase_plan(
    request: SubscriptionPurchaseRequest,
    db: Session = Depends(get_db)
):

    try:

        return purchase_subscription(
            db,
            request.student_id,
            request.plan_id
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.get("/sync-pass/subscriptions/{student_id}")
def student_subscriptions(
    student_id: int,
    db: Session = Depends(get_db)
):

    try:

        return list_student_subscriptions(
            db, student_id
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.get("/sync-credits/wallet/{student_id}")
def student_wallet(
    student_id: int,
    db: Session = Depends(get_db)
):

    try:

        return get_wallet(db, student_id)

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

from schemas import CreditRedemptionRequest
from services.sync_credits import redeem_order_credits

@router.post("/sync-credits/redeem")
def redeem_credits(
    request: CreditRedemptionRequest,
    db: Session = Depends(get_db)
):

    try:

        return redeem_order_credits(
            db,
            request.student_id,
            request.order_id
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )