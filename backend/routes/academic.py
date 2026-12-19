from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db

from schemas import TimetableUploadRequest

from services.sync_scan import (
    save_timetable,
    get_timetable
)

from services.sync_focus import get_focus_plan


router = APIRouter(
    prefix="/api",
    tags=["SyncScan & SyncFocus"]
)


@router.post("/sync-scan/timetable")
def upload_timetable(
    request: TimetableUploadRequest,
    db: Session = Depends(get_db)
):

    try:

        return save_timetable(
            db,
            request.student_id,
            request.entries
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.get("/sync-scan/timetable/{student_id}")
def student_timetable(
    student_id: int,
    db: Session = Depends(get_db)
):

    try:

        return get_timetable(db, student_id)

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.get("/sync-focus/plan/{student_id}")
def focus_plan(
    student_id: int,
    db: Session = Depends(get_db)
):

    try:

        return get_focus_plan(db, student_id)

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )