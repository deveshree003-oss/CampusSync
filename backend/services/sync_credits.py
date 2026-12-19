
from datetime import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import select, func

from models import (
    Subscription,
    CreditTransaction,
    MealPlan,
    Student
)

from services.sync_collective import money


IST = ZoneInfo("Asia/Kolkata")


def get_credit_balance(db, subscription_id):

    balance = db.scalar(
        select(
            func.coalesce(
                func.sum(CreditTransaction.amount), 0
            )
        ).where(
            CreditTransaction.subscription_id
            == subscription_id
        )
    )

    return money(balance)


def get_active_subscriptions(db, student_id):

    today = datetime.now(IST).date()

    return db.scalars(
        select(Subscription)
        .where(
            Subscription.student_id == student_id,
            Subscription.status == "active",
            Subscription.start_date <= today,
            Subscription.expiry_date >= today
        )
        .order_by(Subscription.expiry_date)
    ).all()


def get_wallet(db, student_id):

    student = db.get(Student, student_id)

    if not student:
        raise ValueError("Student not found")

    subscriptions = get_active_subscriptions(
        db, student_id
    )

    total_balance = Decimal("0")

    wallets = []
    transactions = []

    for subscription in subscriptions:

        plan = db.get(
            MealPlan,
            subscription.meal_plan_id
        )

        balance = get_credit_balance(
            db,
            subscription.id
        )

        total_balance += balance

        wallets.append({
            "subscription_id": subscription.id,
            "plan_name": plan.name,
            "available_credits": float(balance),
            "expiry_date": subscription.expiry_date.isoformat()
        })

        records = db.scalars(
            select(CreditTransaction)
            .where(
                CreditTransaction.subscription_id
                == subscription.id
            )
        ).all()

        for record in records:

            transactions.append({
                "transaction_id": record.id,
                "subscription_id": subscription.id,
                "amount": float(record.amount),
                "type": record.transaction_type,
                "description": record.description,
                "created_at": record.created_at.isoformat()
            })

    transactions.sort(
        key=lambda x: x["created_at"],
        reverse=True
    )

    return {
        "module": "SyncCredits",
        "student_id": student_id,
        "total_available_credits": float(total_balance),
        "active_subscriptions": wallets,
        "transactions": transactions
    }


def redeem_order_credits(db, student_id, order_id):

    from models import Order, Restaurant

    try:

        # Lock student to serialize wallet operations.
        student = db.scalars(
            select(Student)
            .where(Student.id == student_id)
            .with_for_update()
        ).first()

        if not student:
            raise ValueError("Student not found")

        order = db.scalars(
            select(Order)
            .where(Order.id == order_id)
            .with_for_update()
        ).first()

        if not order:
            raise ValueError("Order not found")

        if order.student_id != student_id:
            raise ValueError("Order ownership mismatch")

        if order.status != "confirmed":
            raise ValueError(
                "Order must be finalized before redemption"
            )

        restaurant = db.get(
            Restaurant,
            order.restaurant_id
        )

        if not restaurant.accepts_syncpass:
            raise ValueError(
                "Restaurant does not accept SyncPass"
            )

        existing = db.scalars(
            select(CreditTransaction).where(
                CreditTransaction.order_id == order_id,
                CreditTransaction.transaction_type == "redemption"
            )
        ).first()

        if existing or (order.credits_used or 0) > 0:
            raise ValueError(
                "Credits already redeemed for this order"
            )

        subscriptions = get_active_subscriptions(
            db, student_id
        )

        # Credits cover food, not delivery charges.
        eligible_amount = money(
            max(
                0,
                order.total_amount - order.delivery_fee
            )
        )

        remaining = eligible_amount
        total_redeemed = Decimal("0")

        # Earliest expiry first.
        for subscription in subscriptions:

            if remaining <= 0:
                break

            balance = get_credit_balance(
                db, subscription.id
            )

            if balance <= 0:
                continue

            deduction = money(
                min(balance, remaining)
            )

            transaction = CreditTransaction(
                subscription_id=subscription.id,
                order_id=order.id,
                amount=-deduction,
                transaction_type="redemption",
                description=f"Credits redeemed for order {order.id}"
            )

            db.add(transaction)

            total_redeemed += deduction
            remaining -= deduction

        if total_redeemed <= 0:
            raise ValueError(
                "No eligible credits available"
            )

        order.credits_used = money(total_redeemed)

        cash_payable = money(
            order.total_amount - total_redeemed
        )

        order.payment_status = "simulated"

        result = {
            "module": "SyncCredits",
            "message": "Credits redeemed successfully",
            "order_id": order.id,
            "student_id": student_id,
            "order_total": float(order.total_amount),
            "credits_redeemed": float(total_redeemed),
            "cash_payable": float(cash_payable),
            "payment_status": "simulated"
        }

        db.commit()

        return result

    except Exception:

        db.rollback()
        raise
