from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db

from schemas import TimetableUploadRequest

from services.sync_scan import (
    save_timetable,
    get_timetable
)

from services.sync_focus import get_focus_plan

from fastapi import File, UploadFile
from starlette.concurrency import run_in_threadpool

from services.gemini_ocr import (
    extract_timetable,
    ExtractionError
)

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


@router.post("/sync-scan/extract")
async def scan_timetable(
    file: UploadFile = File(...)
):

    MAX_FILE_SIZE = 10 * 1024 * 1024

    try:
        contents = await file.read(MAX_FILE_SIZE + 1)
    finally:
        await file.close()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Maximum file size is 10 MB"
        )

    if contents.startswith(b"\x89PNG\r\n\x1a\n"):
        mime_type = "image/png"

    elif contents.startswith(b"\xff\xd8\xff"):
        mime_type = "image/jpeg"

    elif contents.startswith(b"%PDF-"):
        mime_type = "application/pdf"

    else:
        raise HTTPException(
            status_code=415,
            detail="Upload a valid PNG, JPEG or PDF timetable"
        )

    try:
        return await run_in_threadpool(
            extract_timetable,
            contents,
            mime_type
        )

    except ExtractionError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        ) from None
