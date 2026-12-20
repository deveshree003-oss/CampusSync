from datetime import datetime, date
from calendar import monthrange
from collections import defaultdict
from zoneinfo import ZoneInfo

from sqlalchemy import select

from models import (
    Student,
    Order,
    Restaurant,
    Subscription,
    MealPlan
)

from services.sync_collective import money


IST = ZoneInfo("Asia/Kolkata")


def analyse_budget(db, student_id, monthly_budget):

    student = db.get(Student, student_id)

    if not student:
        raise ValueError("Student not found")

    if monthly_budget <= 0:
        raise ValueError("Budget must be positive")

    today = datetime.now(IST).date()

    month_start = date(
        today.year,
        today.month,
        1
    )

    days_in_month = monthrange(
        today.year,
        today.month
    )[1]

    days_remaining = days_in_month - today.day

    orders = db.scalars(
        select(Order).where(
            Order.student_id == student_id,
            Order.status.in_([
                "confirmed",
                "delivered",
                "completed"
            ])
        )
    ).all()

    food_spending = money(0)
    delivery_spending = money(0)
    savings = money(0)
    subscription_spending = money(0)

    daily_spending = defaultdict(float)

    for order in orders:

        order_date = order.created_at.astimezone(
            IST
        ).date()

        if not month_start <= order_date <= today:
            continue

        restaurant = db.get(
            Restaurant,
            order.restaurant_id
        )

        cash_paid = money(
            order.total_amount
            - (order.credits_used or 0)
        )

        food_spending += cash_paid

        delivery_spending += money(
            order.delivery_fee
        )

        savings += money(
            order.discount
            + max(
                0,
                restaurant.base_delivery_fee
                - order.delivery_fee
            )
        )

        daily_spending[
            order_date.isoformat()
        ] += float(cash_paid)

    subscriptions = db.scalars(
        select(Subscription).where(
            Subscription.student_id == student_id,
            Subscription.start_date >= month_start,
            Subscription.start_date <= today
        )
    ).all()

    for subscription in subscriptions:

        plan = db.get(
            MealPlan,
            subscription.meal_plan_id
        )

        subscription_spending += money(plan.price)

        daily_spending[
            subscription.start_date.isoformat()
        ] += float(plan.price)

    total_spending = money(
        food_spending + subscription_spending
    )

    remaining_budget = money(
        monthly_budget - total_spending
    )

    average_daily_spending = money(
        total_spending / today.day
    )

    projected_spending = money(
        average_daily_spending * days_in_month
    )

    recommended_daily_limit = money(
        max(0, remaining_budget)
        / max(1, days_remaining)
    )

    utilization = round(
        float(total_spending / monthly_budget) * 100,
        2
    )

    if utilization >= 100:
        status = "over_budget"

    elif projected_spending > monthly_budget:
        status = "at_risk"

    else:
        status = "on_track"

    recommendations = []

    if projected_spending > monthly_budget:

        recommendations.append(
            "Prefer pooled deliveries to reduce costs"
        )

        recommendations.append(
            "Compare ordering options using SyncSmart"
        )

    if delivery_spending > total_spending * money("0.15"):

        recommendations.append(
            "Reduce individual delivery charges using SyncCircles"
        )

    if status == "on_track":

        recommendations.append(
            "Current spending is within your monthly budget"
        )

    return {
        "module": "SyncBudget",
        "student_id": student_id,
        "month": today.strftime("%B %Y"),
        "monthly_budget": float(monthly_budget),
        "total_spending": float(total_spending),
        "order_cash_spending": float(food_spending),
        "delivery_spending": float(delivery_spending),
        "subscription_spending": float(subscription_spending),
        "total_savings": float(savings),
        "remaining_budget": float(remaining_budget),
        "budget_utilization": utilization,
        "days_remaining": days_remaining,
        "average_daily_spending": float(
            average_daily_spending
        ),
        "projected_month_end_spending": float(
            projected_spending
        ),
        "recommended_daily_limit": float(
            recommended_daily_limit
        ),
        "status": status,
        "recommendations": recommendations,
        "daily_spending": [
            {
                "date": day,
                "amount": round(amount, 2)
            }
            for day, amount in sorted(
                daily_spending.items()
            )
        ]
    }


# ==========================================
# PERSISTENT MONTHLY BUDGET SETTINGS
# ==========================================

def save_student_budget(db, student_id, monthly_limit):

    from models import StudentBudget

    try:

        student = db.scalars(
            select(Student)
            .where(Student.id == student_id)
            .with_for_update()
        ).first()

        if not student:
            raise ValueError("Student not found")

        monthly_limit = money(monthly_limit)

        if monthly_limit <= 0:
            raise ValueError("Budget must be positive")

        today = datetime.now(IST).date()

        budget = db.scalars(
            select(StudentBudget).where(
                StudentBudget.student_id == student_id,
                StudentBudget.month == today.month,
                StudentBudget.year == today.year
            )
        ).first()

        if budget:

            budget.monthly_limit = monthly_limit

        else:

            budget = StudentBudget(
                student_id=student_id,
                monthly_limit=monthly_limit,
                month=today.month,
                year=today.year
            )

            db.add(budget)

        db.commit()

        return {
            "module": "SyncBudget",
            "student_id": student_id,
            "monthly_budget": float(monthly_limit),
            "month": today.month,
            "year": today.year,
            "message": "Monthly budget saved successfully"
        }

    except Exception:

        db.rollback()
        raise


def get_student_budget(db, student_id):

    from models import StudentBudget

    if not db.get(Student, student_id):
        raise ValueError("Student not found")

    today = datetime.now(IST).date()

    budget = db.scalars(
        select(StudentBudget).where(
            StudentBudget.student_id == student_id,
            StudentBudget.month == today.month,
            StudentBudget.year == today.year
        )
    ).first()

    return (
        money(budget.monthly_limit)
        if budget else money(3000)
    )
