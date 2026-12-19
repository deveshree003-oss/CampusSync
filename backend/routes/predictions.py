
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from services.sync_predict import predict_demand


router = APIRouter(
    prefix="/api/sync-predict",
    tags=["SyncPredict"]
)


@router.get("/forecast")
def demand_forecast(
    forecast_date: date,
    campus_id: int = 1,
    db: Session = Depends(get_db)
):

    try:

        return predict_demand(
            db=db,
            campus_id=campus_id,
            forecast_date=forecast_date
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
