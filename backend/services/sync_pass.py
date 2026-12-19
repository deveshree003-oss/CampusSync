
from datetime import datetime, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import select

from models import (
    Student,
    MealPlan,
    Subscription,
    CreditTransaction,
    Restaurant
)

from services.sync_credits import get_credit_balance
from services.sync_collective import money


IST = ZoneInfo("Asia/Kolkata")


# ==========================================
# 1. AVAILABLE MEAL PLANS
# ==========================================

def list_meal_plans(db, campus_id):

    plans = db.scalars(
        select(MealPlan).where(
            MealPlan.campus_id == campus_id,
            MealPlan.is_active.is_(True)
        )
    ).all()

    restaurants = db.scalars(
        select(Restaurant).where(
            Restaurant.campus_id == campus_id,
            Restaurant.accepts_syncpass.is_(True),
            Restaurant.is_active.is_(True)
        )
    ).all()

    results = []

    for plan in plans:

        bonus = money(
            plan.total_credits - plan.price
        )

        bonus_percentage = (
            bonus / plan.price * 100
            if plan.price > 0
            else Decimal("0")
        )

        results.append({
            "plan_id": plan.id,
            "name": plan.name,
            "description": plan.description,
            "price": float(plan.price),
            "total_credits": float(plan.total_credits),
            "bonus_credits": float(bonus),
            "bonus_percentage": float(
                money(bonus_percentage)
            ),
            "validity_days": plan.validity_days,
            "eligible_restaurants": len(restaurants)
        })

    return {
        "module": "SyncPass",
        "campus_id": campus_id,
        "plans": results,
        "restaurant_partners": [
            {
                "restaurant_id": restaurant.id,
                "name": restaurant.name,
                "cuisine": restaurant.cuisine
            }
            for restaurant in restaurants
        ]
    }


# ==========================================
# 2. PURCHASE SUBSCRIPTION
# ==========================================

def purchase_subscription(
    db,
    student_id,
    plan_id
):

    try:

        student = db.scalars(
            select(Student)
            .where(Student.id == student_id)
            .with_for_update()
        ).first()

        if not student:
            raise ValueError("Student not found")

        plan = db.get(MealPlan, plan_id)

        if not plan or not plan.is_active:
            raise ValueError("Meal plan unavailable")

        if student.campus_id != plan.campus_id:
            raise ValueError("Campus mismatch")

        today = datetime.now(IST).date()

        existing = db.scalars(
            select(Subscription).where(
                Subscription.student_id == student_id,
                Subscription.meal_plan_id == plan_id,
                Subscription.status == "active",
                Subscription.expiry_date >= today
            )
        ).first()

        if existing:
            raise ValueError(
                "You already have this active meal plan"
            )

        subscription = Subscription(
            student_id=student_id,
            meal_plan_id=plan_id,
            start_date=today,
            expiry_date=today + timedelta(
                days=plan.validity_days - 1
            ),
            status="active"
        )

        db.add(subscription)
        db.flush()

        transaction = CreditTransaction(
            subscription_id=subscription.id,
            amount=plan.total_credits,
            transaction_type="purchase",
            description=f"Purchased {plan.name}"
        )

        db.add(transaction)
        db.flush()

        result = {
            "module": "SyncPass",
            "message": "Subscription activated",
            "subscription_id": subscription.id,
            "student_id": student_id,
            "plan_name": plan.name,
            "amount_paid": float(plan.price),
            "credits_allocated": float(
                plan.total_credits
            ),
            "start_date": today.isoformat(),
            "expiry_date": (
                subscription.expiry_date.isoformat()
            ),
            "payment_status": "simulated"
        }

        db.commit()

        return result

    except Exception:

        db.rollback()
        raise


# ==========================================
# 3. STUDENT SUBSCRIPTIONS
# ==========================================

def list_student_subscriptions(db, student_id):

    if not db.get(Student, student_id):
        raise ValueError("Student not found")

    today = datetime.now(IST).date()

    subscriptions = db.scalars(
        select(Subscription).where(
            Subscription.student_id == student_id
        )
    ).all()

    results = []

    for subscription in subscriptions:

        plan = db.get(
            MealPlan,
            subscription.meal_plan_id
        )

        balance = get_credit_balance(
            db,
            subscription.id
        )

        status = subscription.status

        if subscription.expiry_date < today:
            status = "expired"

        results.append({
            "subscription_id": subscription.id,
            "plan_name": plan.name,
            "start_date": subscription.start_date.isoformat(),
            "expiry_date": subscription.expiry_date.isoformat(),
            "status": status,
            "remaining_credits": float(balance),
            "days_remaining": max(
                0,
                (subscription.expiry_date - today).days + 1
            )
        })

    return {
        "module": "SyncPass",
        "student_id": student_id,
        "subscriptions": results
    }
