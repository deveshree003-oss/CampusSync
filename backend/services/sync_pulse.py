
from datetime import datetime, date, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from models import (
    Student,
    Restaurant,
    TimetableSlot,
    DeliverySlot,
    ExamSchedule,
    Order
)

IST = ZoneInfo("Asia/Kolkata")


def overlaps(start_a, end_a, start_b, end_b):
    """
    Check whether two time intervals overlap.
    """

    return start_a < end_b and end_a > start_b


def to_minutes(value):
    """
    Convert a time object into minutes since midnight.
    """

    return value.hour * 60 + value.minute


def get_recommendations(
    db: Session,
    student_id: int,
    restaurant_id: int,
    delivery_date: date,
    preferred_time: time = time(12, 30)
):

    # =====================================
    # 1. FETCH STUDENT AND RESTAURANT
    # =====================================

    student = db.get(Student, student_id)

    if not student:
        raise ValueError("Student not found")

    restaurant = db.get(Restaurant, restaurant_id)

    if not restaurant or not restaurant.is_active:
        raise ValueError("Restaurant unavailable")

    if student.campus_id != restaurant.campus_id:
        raise ValueError(
            "Restaurant belongs to a different campus"
        )

    # =====================================
    # 2. FETCH ACADEMIC COMMITMENTS
    # =====================================

    weekday = delivery_date.weekday()

    timetable = db.scalars(
        select(TimetableSlot).where(
            TimetableSlot.student_id == student_id,
            TimetableSlot.day_of_week == weekday
        )
    ).all()

    exams = db.scalars(
        select(ExamSchedule).where(
            ExamSchedule.student_id == student_id,
            ExamSchedule.exam_date == delivery_date
        )
    ).all()

    commitments = []

    for entry in timetable:

        if entry.slot_type.lower() not in [
            "break", "free", "lunch"
        ]:

            commitments.append(
                (entry.start_time, entry.end_time)
            )

    for exam in exams:

        if exam.start_time and exam.end_time:

            commitments.append(
                (exam.start_time, exam.end_time)
            )

    # =====================================
    # 3. FETCH CAMPUS DELIVERY WINDOWS
    # =====================================

    slots = db.scalars(
        select(DeliverySlot).where(
            DeliverySlot.campus_id == student.campus_id,
            DeliverySlot.delivery_date == delivery_date,
            DeliverySlot.is_active.is_(True)
        )
    ).all()

    now = datetime.now(IST)

    recommendations = []
    rejected_slots = []

    # Estimate travel time at 15 km/h
    travel_minutes = (
        (restaurant.distance_km or 0) / 15
    ) * 60

    preparation_minutes = (
        restaurant.preparation_time_minutes or 20
    )

    estimated_lead_time = (
        preparation_minutes + travel_minutes + 5
    )

    # =====================================
    # 4. FILTER AND SCORE DELIVERY WINDOWS
    # =====================================

    for slot in slots:

        slot_start = datetime.combine(
            delivery_date,
            slot.start_time,
            tzinfo=IST
        )

        slot_end = datetime.combine(
            delivery_date,
            slot.end_time,
            tzinfo=IST
        )

        rejection_reason = None

        # Check preparation and travel time

        earliest_arrival = now + timedelta(
            minutes=estimated_lead_time
        )

        if slot_start < earliest_arrival:

            rejection_reason = (
                "Insufficient preparation or delivery time"
            )

        # Check restaurant operating hours
        # MVP assumes same-day operating hours.

        if not rejection_reason:

            if (
                restaurant.opening_time
                and restaurant.closing_time
            ):

                latest_order_start = (
                    slot_start - timedelta(
                        minutes=estimated_lead_time
                    )
                )

                if (
                    latest_order_start.date() != delivery_date
                    or latest_order_start.time()
                    < restaurant.opening_time
                    or slot.end_time > restaurant.closing_time
                ):

                    rejection_reason = "Restaurant closed"

        # Check timetable and exam conflicts

        if not rejection_reason:

            for busy_start, busy_end in commitments:

                if overlaps(
                    slot.start_time,
                    slot.end_time,
                    busy_start,
                    busy_end
                ):

                    rejection_reason = (
                        "Academic schedule conflict"
                    )

                    break

        # Check delivery capacity

        occupied = db.scalar(
            select(func.count(Order.id)).where(
                Order.delivery_slot_id == slot.id,
                Order.status.notin_([
                    "cancelled", "failed"
                ])
            )
        ) or 0

        remaining_capacity = slot.max_orders - occupied

        if remaining_capacity <= 0:

            rejection_reason = "Delivery slot full"

        if rejection_reason:

            rejected_slots.append({
                "slot_id": slot.id,
                "start_time": slot.start_time.isoformat(),
                "end_time": slot.end_time.isoformat(),
                "reason": rejection_reason
            })

            continue

        # =================================
        # 5. CALCULATE SUITABILITY SCORE
        # =================================

        # A. Preferred meal timing (40)

        slot_midpoint = (
            to_minutes(slot.start_time)
            + to_minutes(slot.end_time)
        ) / 2

        time_difference = abs(
            slot_midpoint - to_minutes(preferred_time)
        )

        time_score = max(
            0,
            40 * (1 - time_difference / 180)
        )

        # B. Academic buffer (25)

        gaps = []

        for busy_start, busy_end in commitments:

            if busy_end <= slot.start_time:

                gaps.append(
                    to_minutes(slot.start_time)
                    - to_minutes(busy_end)
                )

            elif busy_start >= slot.end_time:

                gaps.append(
                    to_minutes(busy_start)
                    - to_minutes(slot.end_time)
                )

        minimum_gap = min(gaps) if gaps else 30

        buffer_score = 25 * min(
            minimum_gap / 30,
            1
        )

        # C. Preferred delivery location (20)

        preferred_location = (
            student.preferred_delivery_point or ""
        ).strip().lower()

        actual_location = (
            slot.delivery_point or ""
        ).strip().lower()

        location_score = (
            20 if preferred_location == actual_location
            else 5
        )

        # D. Available capacity (15)

        capacity_score = 15 * min(
            remaining_capacity / slot.max_orders,
            1
        )

        total_score = round(
            time_score
            + buffer_score
            + location_score
            + capacity_score,
            2
        )

        recommendations.append({

            "slot_id": slot.id,

            "delivery_date": delivery_date.isoformat(),

            "start_time": slot.start_time.isoformat(),

            "end_time": slot.end_time.isoformat(),

            "delivery_point": slot.delivery_point,

            "remaining_capacity": remaining_capacity,

            "estimated_lead_time_minutes": round(
                estimated_lead_time
            ),

            "score": total_score,

            "score_breakdown": {
                "timing": round(time_score, 2),
                "academic_buffer": round(buffer_score, 2),
                "location": location_score,
                "capacity": round(capacity_score, 2)
            },

            "reason": (
                "No academic conflict; "
                "delivery window available"
            )
        })

    # =====================================
    # 6. RANK RECOMMENDATIONS
    # =====================================

    recommendations.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    for index, item in enumerate(recommendations):

        item["recommended"] = index == 0

    return {

        "module": "SyncPulse",

        "student_id": student_id,

        "restaurant_id": restaurant_id,

        "restaurant_name": restaurant.name,

        "delivery_date": delivery_date.isoformat(),

        "total_available_slots": len(recommendations),

        "best_slot": (
            recommendations[0]
            if recommendations else None
        ),

        "recommendations": recommendations,

        "rejected_slots": rejected_slots
    }
