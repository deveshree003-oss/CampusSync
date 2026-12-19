from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db

from services.micro_markets import analyse_micro_market


router = APIRouter(
    prefix="/api/micro-markets",
    tags=["MicroMarkets"]
)


@router.get("/analytics")
def market_analytics(

    campus_id: int = Query(1, gt=0),

    days: int = Query(30, ge=1, le=365),

    db: Session = Depends(get_db)
):

    return analyse_micro_market(
        db=db,
        campus_id=campus_id,
        days=days
    )