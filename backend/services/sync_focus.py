from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo

from sqlalchemy import select

from models import (
    Student,
    ExamSchedule,
    Restaurant
)

from services.sync_pulse import get_recommendations


IST = ZoneInfo("Asia/Kolkata")


def get_focus_plan(db, student_id):

    student = db.get(Student, student_id)

    if not student:
        raise ValueError("Student not found")

    today = datetime.now(IST).date()
    end_date = today + timedelta(days=14)

    exams = db.scalars(
        select(ExamSchedule)
        .where(
            ExamSchedule.student_id == student_id,
            ExamSchedule.exam_date >= today,
            ExamSchedule.exam_date <= end_date
        )
        .order_by(
            ExamSchedule.exam_date,
            ExamSchedule.start_time
        )
    ).all()

    upcoming_exams = []

    for exam in exams:

        upcoming_exams.append({
            "exam_id": exam.id,
            "exam_date": exam.exam_date.isoformat(),
            "start_time": exam.start_time.isoformat(),
            "end_time": exam.end_time.isoformat(),
            "subject": exam.subject,
            "days_remaining": (
                exam.exam_date - today
            ).days
        })

    next_exam = (
        upcoming_exams[0]
        if upcoming_exams else None
    )

    focus_mode = (
        next_exam is not None
        and next_exam["days_remaining"] <= 7
    )

    if not focus_mode:

        return {
            "module": "SyncFocus",
            "student_id": student_id,
            "focus_mode": False,
            "next_exam": next_exam,
            "upcoming_exams": upcoming_exams,
            "meal_recommendations": [],
            "message": "No exams within the next 7 days"
        }

    restaurants = db.scalars(
        select(Restaurant).where(
            Restaurant.campus_id == student.campus_id,
            Restaurant.is_active.is_(True)
        )
    ).all()

    exam_date = exams[0].exam_date

    recommendations = []

    for restaurant in restaurants:

        pulse = get_recommendations(
            db=db,
            student_id=student_id,
            restaurant_id=restaurant.id,
            delivery_date=exam_date,
            preferred_time=time(12, 30)
        )

        best_slot = pulse["best_slot"]

        if best_slot:

            recommendations.append({
                "restaurant_id": restaurant.id,
                "restaurant_name": restaurant.name,
                "delivery_date": exam_date.isoformat(),
                "delivery_slot": best_slot,
                "score": best_slot["score"]
            })

    recommendations.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return {
        "module": "SyncFocus",
        "student_id": student_id,
        "focus_mode": True,
        "next_exam": next_exam,
        "upcoming_exams": upcoming_exams,
        "meal_recommendations": recommendations[:5],
        "suggestions": [
            "Schedule meals around examination timings",
            "Pre-plan delivery windows using SyncPulse",
            "Use compatible pooled deliveries to save money",
            "Avoid delivery interruptions during examinations"
        ],
        "message": "Exam-aware meal planning activated"
    }