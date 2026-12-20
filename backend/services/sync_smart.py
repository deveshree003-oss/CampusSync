from decimal import Decimal
from sqlalchemy import select

from models import (
    Student,
    Restaurant,
    MenuItem,
    SyncCircle,
    DeliverySlot
)

from services.sync_collective import (
    money,
    calculate_item_discount
)

from services.sync_circles import get_circle_orders
from services.sync_credits import get_wallet
from services.sync_pulse import get_recommendations

from datetime import datetime, timezone


def compare_options(
    db,
    student_id,
    restaurant_id,
    menu_item_id,
    quantity,
    delivery_slot_id
):

    student = db.get(Student, student_id)
    restaurant = db.get(Restaurant, restaurant_id)
    item = db.get(MenuItem, menu_item_id)
    slot = db.get(DeliverySlot, delivery_slot_id)

    if not all([student, restaurant, item, slot]):
        raise ValueError("Invalid student, restaurant, item or slot")

    if not restaurant.is_active or not item.is_available:
        raise ValueError("Restaurant or item unavailable")

    if item.restaurant_id != restaurant_id:
        raise ValueError("Restaurant and menu item mismatch")

    if not (
        student.campus_id
        == restaurant.campus_id
        == slot.campus_id
    ):
        raise ValueError("Campus mismatch")

    if quantity <= 0:
        raise ValueError("Invalid quantity")

    pulse = get_recommendations(
        db,
        student_id,
        restaurant_id,
        slot.delivery_date
    )

    if slot.id not in {
        entry["slot_id"]
        for entry in pulse["recommendations"]
    }:
        raise ValueError("Delivery slot is not feasible")

    subtotal = money(item.price * quantity)
    delivery_fee = money(restaurant.base_delivery_fee)

    if subtotal < restaurant.minimum_order:
        raise ValueError("Minimum order not satisfied")

    individual_total = money(subtotal + delivery_fee)

    options = [{
        "method": "individual",
        "food_cost": float(subtotal),
        "delivery_fee": float(delivery_fee),
        "discount": 0,
        "total": float(individual_total),
        "cash_payable": float(individual_total),
        "savings": 0,
        "available": True
    }]

    # =====================================
    # SYNCCIRCLES + SYNCCOLLECTIVE
    # =====================================

    circles = db.scalars(
        select(SyncCircle).where(
            SyncCircle.restaurant_id == restaurant_id,
            SyncCircle.campus_id == student.campus_id,
            SyncCircle.delivery_slot_id == delivery_slot_id,
            SyncCircle.status == "open",
            SyncCircle.expires_at > datetime.now(timezone.utc)
        )
    ).all()

    from models import OrderItem

    for circle in circles:

        orders = get_circle_orders(db, circle.id)

        members = {
            order.student_id for order in orders
        }

        if student_id in members:
            continue

        if len(members) >= circle.maximum_members:
            continue

        projected_members = len(members) + 1

        unlocked = (
            projected_members >= circle.minimum_members
        )

        pooled_fee = delivery_fee
        discount = Decimal("0")

        if unlocked:

            pooled_fee = money(
                circle.total_delivery_fee
                / projected_members
            )

            if restaurant.accepts_collective:

                order_ids = [
                    order.id for order in orders
                ]

                existing_items = db.scalars(
                    select(OrderItem).where(
                        OrderItem.order_id.in_(order_ids),
                        OrderItem.menu_item_id == menu_item_id
                    )
                ).all()

                collective_quantity = quantity + sum(
                    entry.quantity
                    for entry in existing_items
                )

                result = calculate_item_discount(
                    db,
                    restaurant_id,
                    menu_item_id,
                    item.price,
                    quantity,
                    collective_quantity
                )

                discount = result["discount"]

        pooled_total = money(
            subtotal - discount + pooled_fee
        )

        options.append({
            "method": "pooled",
            "circle_id": circle.id,
            "projected_members": projected_members,
            "pooling_unlocked": unlocked,
            "food_cost": float(subtotal),
            "delivery_fee": float(pooled_fee),
            "discount": float(discount),
            "total": float(pooled_total),
            "cash_payable": float(pooled_total),
            "savings": float(
                individual_total - pooled_total
            ),
            "available": True,
            "pricing_status": "provisional"
        })

    
    # =====================================
    # SYNCPASS + SYNCCREDITS
    # =====================================

    wallet = get_wallet(db, student_id)

    balance = money(
        wallet["total_available_credits"]
    )

    credit_options = []

    if restaurant.accepts_syncpass and balance > 0:

        for option in options:

            total = money(option["total"])

            fee = money(option["delivery_fee"])

            eligible_food_cost = money(
                max(Decimal("0"), total - fee)
            )

            credits_used = money(
                min(balance, eligible_food_cost)
            )

            if credits_used <= 0:
                continue

            cash_payable = money(
                total - credits_used
            )

            credit_option = {

                **option,

                "method": (
                    "subscription"
                    if option["method"] == "individual"
                    else "pooled_subscription"
                ),

                "base_method": option["method"],

                "credits_available": float(balance),

                "credits_used": float(credits_used),

                "cash_payable": float(cash_payable),

                "available": True,

                "redemption_endpoint":
                    "/api/sync-credits/redeem",

                "requires_confirmed_order": True,

                "pricing_status": (
                    "provisional"
                    if option["method"] == "pooled"
                    else "estimated"
                )
            }

            credit_options.append(credit_option)

    options.extend(credit_options)

    available_options = [
        option for option in options
        if option["available"]
    ]

    # Lowest total economic cost.

    best_value = min(
        available_options,
        key=lambda option: option["total"]
    )

    # Lowest immediate out-of-pocket payment.

    lowest_cash_payment = min(
        available_options,
        key=lambda option: option["cash_payable"]
    )

    return {

        "module": "SyncSmart",

        "student_id": student_id,

        "restaurant_name": restaurant.name,

        "item_name": item.name,

        "quantity": quantity,

        "individual_baseline": float(
            individual_total
        ),

        "wallet_balance": float(balance),

        "best_value": best_value,

        "lowest_cash_payment": lowest_cash_payment,

        "options": options,

        "pricing_note": (
            "Pooled prices are provisional until "
            "circle finalization. Credit redemption "
            "requires a confirmed order."
        )
    }
