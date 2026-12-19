
from collections import defaultdict

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from models import (
    Student,
    Restaurant,
    MenuItem,
    DeliverySlot,
    SyncCircle,
    Order,
    OrderItem
)

from services.sync_collective import (
    money,
    calculate_item_discount
)

from services.sync_pulse import get_recommendations


IST = ZoneInfo("Asia/Kolkata")

MINIMUM_MEMBERS = 3
MAXIMUM_MEMBERS = 10


# ==========================================
# 1. FETCH ACTIVE ORDERS
# ==========================================

def get_circle_orders(db, circle_id):

    return db.scalars(
        select(Order)
        .where(
            Order.circle_id == circle_id,
            Order.status == "pending"
        )
        .order_by(Order.id)
    ).all()


# ==========================================
# 2. RECALCULATE CIRCLE PRICING
# ==========================================

def recalculate_circle(db: Session, circle: SyncCircle):

    orders = get_circle_orders(db, circle.id)

    member_count = len({
        order.student_id for order in orders
    })

    if not orders:
        return

    restaurant = db.get(
        Restaurant,
        circle.restaurant_id
    )

    pooling_unlocked = (
        member_count >= circle.minimum_members
    )

    quantities = defaultdict(int)
    items_by_order = defaultdict(list)

    order_ids = [order.id for order in orders]

    all_items = db.scalars(
        select(OrderItem).where(
            OrderItem.order_id.in_(order_ids)
        )
    ).all()

    for item in all_items:

        quantities[item.menu_item_id] += item.quantity

        items_by_order[item.order_id].append(item)

    # Split delivery charges in integer paise.
    # This prevents rounding discrepancies.

    total_paise = int(
        money(circle.total_delivery_fee) * 100
    )

    base_share, remainder = divmod(
        total_paise,
        len(orders)
    )

    for index, order in enumerate(orders):

        subtotal = Decimal("0")
        food_discount = Decimal("0")

        for item in items_by_order[order.id]:

            subtotal += (
                item.unit_price * item.quantity
            )

            if (
                pooling_unlocked
                and restaurant.accepts_collective
            ):

                result = calculate_item_discount(
                    db=db,
                    restaurant_id=restaurant.id,
                    menu_item_id=item.menu_item_id,
                    unit_price=item.unit_price,
                    individual_quantity=item.quantity,
                    collective_quantity=quantities[
                        item.menu_item_id
                    ]
                )

                food_discount += result["discount"]

        if pooling_unlocked:

            share_paise = base_share + (
                1 if index < remainder else 0
            )

            delivery_fee = (
                Decimal(share_paise) / Decimal("100")
            )

        else:

            delivery_fee = money(
                restaurant.base_delivery_fee
            )

        order.subtotal = money(subtotal)

        order.discount = money(food_discount)

        order.delivery_fee = money(delivery_fee)

        order.total_amount = money(
            subtotal
            - food_discount
            + delivery_fee
        )

    db.flush()


# ==========================================
# 3. CIRCLE RESPONSE
# ==========================================

def get_circle_summary(db: Session, circle: SyncCircle):

    orders = db.scalars(
    select(Order)
    .where(
        Order.circle_id == circle.id,
        Order.status.in_([
            "pending",
            "confirmed",
            "delivered",
            "completed"
        ])
    )
    .order_by(Order.id)
).all()

    restaurant = db.get(
        Restaurant,
        circle.restaurant_id
    )

    slot = db.get(
        DeliverySlot,
        circle.delivery_slot_id
    )

    member_count = len({
        order.student_id for order in orders
    })

    pooling_unlocked = (
        member_count >= circle.minimum_members
    )

    now = datetime.now(timezone.utc)

    expired = (
        circle.expires_at is not None
        and circle.expires_at <= now
    )

    total_savings = Decimal("0")

    for order in orders:

        original_total = (
            order.subtotal
            + restaurant.base_delivery_fee
        )

        total_savings += (
            original_total - order.total_amount
        )

    return {

        "circle_id": circle.id,

        "restaurant_id": restaurant.id,

        "restaurant_name": restaurant.name,

        "delivery_slot_id": slot.id,

        "delivery_date": slot.delivery_date.isoformat(),

        "start_time": slot.start_time.isoformat(),

        "end_time": slot.end_time.isoformat(),

        "delivery_point": slot.delivery_point,

        "member_count": member_count,

        "minimum_members": circle.minimum_members,

        "maximum_members": circle.maximum_members,

        "members_needed": max(
            0,
            circle.minimum_members - member_count
        ),

        "pooling_unlocked": pooling_unlocked,

        "status": (
            "expired"
             if expired and circle.status == "open"
            else circle.status
    ),

        "accepting_orders": (
            not expired
            and circle.status == "open"
            and member_count < circle.maximum_members
        ),

        "expires_at": (
            circle.expires_at.isoformat()
            if circle.expires_at else None
        ),

        "total_circle_savings": float(
            money(total_savings)
        ),

        "pricing_status": (
            "final"
            if circle.status == "finalized"
            else "provisional"
    ),

        "orders": [

            {
                "order_id": order.id,

                "student_id": order.student_id,

                "subtotal": float(order.subtotal),

                "food_discount": float(order.discount),

                "delivery_fee": float(order.delivery_fee),

                "total_amount": float(order.total_amount),

                "savings": float(money(
                    order.subtotal
                    + restaurant.base_delivery_fee
                    - order.total_amount
                ))
            }

            for order in orders
        ]
    }


# ==========================================
# 4. AUTOMATIC ORDER MATCHING
# ==========================================

def place_pooled_order(
    db: Session,
    student_id: int,
    restaurant_id: int,
    delivery_slot_id: int,
    items: list,
    individual: bool = False
):

    try:

        student = db.get(Student, student_id)

        if not student:
            raise ValueError("Student not found")

        restaurant = db.get(
            Restaurant,
            restaurant_id
        )

        if not restaurant or not restaurant.is_active:
            raise ValueError("Restaurant unavailable")

        # Lock the delivery slot during allocation.
        # Concurrent orders using this service must
        # acquire the same lock before allocation.

        slot = db.scalars(
            select(DeliverySlot)
            .where(
                DeliverySlot.id == delivery_slot_id
            )
            .with_for_update()
        ).first()

        if not slot or not slot.is_active:
            raise ValueError("Delivery slot unavailable")

        if not (
            student.campus_id
            == restaurant.campus_id
            == slot.campus_id
        ):

            raise ValueError("Campus mismatch")

        now = datetime.now(timezone.utc)

        # Check schedule, preparation time,
        # operating hours and delivery capacity.

        pulse = get_recommendations(
            db=db,
            student_id=student_id,
            restaurant_id=restaurant_id,
            delivery_date=slot.delivery_date
        )

        eligible_slots = {
            entry["slot_id"]
            for entry in pulse["recommendations"]
        }

        if slot.id not in eligible_slots:

            raise ValueError(
                "Selected delivery slot is not feasible"
            )

        # Prevent duplicate orders from the same
        # student, restaurant and delivery slot.

        duplicate = db.scalars(
            select(Order).where(
                Order.student_id == student_id,
                Order.restaurant_id == restaurant_id,
                Order.delivery_slot_id == slot.id,
                Order.status.notin_([
                    "cancelled", "failed"
                ])
            )
        ).first()

        if duplicate:

            raise ValueError(
                "Student already has an order for this slot"
            )

        # Validate and consolidate menu items.

        if not items:
            raise ValueError("Order cannot be empty")

        requested_quantities = defaultdict(int)

        for entry in items:

            quantity = entry["quantity"]

            if quantity <= 0:
                raise ValueError("Invalid quantity")

            requested_quantities[
                entry["menu_item_id"]
            ] += quantity

        validated_items = []

        subtotal = Decimal("0")

        for item_id, quantity in requested_quantities.items():

            menu_item = db.get(MenuItem, item_id)

            if not menu_item:

                raise ValueError(
                    f"Menu item {item_id} not found"
                )

            if menu_item.restaurant_id != restaurant_id:

                raise ValueError(
                    "Menu item belongs to another restaurant"
                )

            if not menu_item.is_available:

                raise ValueError(
                    f"{menu_item.name} is unavailable"
                )

            subtotal += menu_item.price * quantity

            validated_items.append(
                (menu_item, quantity)
            )

        if subtotal < restaurant.minimum_order:

            raise ValueError(
                "Restaurant minimum order not satisfied"
            )


        # =====================================
        # INDIVIDUAL ORDER PLACEMENT
        # =====================================

        if individual:

            delivery_fee = money(
                restaurant.base_delivery_fee
            )

            order = Order(
                student_id=student_id,
                restaurant_id=restaurant_id,
                delivery_slot_id=slot.id,
                circle_id=None,
                order_type="individual",
                subtotal=money(subtotal),
                delivery_fee=delivery_fee,
                discount=Decimal("0"),
                credits_used=Decimal("0"),
                total_amount=money(
                    subtotal + delivery_fee
                ),
                status="confirmed",
                payment_status="simulated"
            )

            db.add(order)
            db.flush()

            for menu_item, quantity in validated_items:

                db.add(
                    OrderItem(
                        order_id=order.id,
                        menu_item_id=menu_item.id,
                        quantity=quantity,
                        unit_price=menu_item.price
                    )
                )

            db.flush()

            result = {
                "module": "CampusSync Orders",
                "message": "Individual order confirmed",
                "order_id": order.id,
                "student_id": student_id,
                "restaurant_id": restaurant_id,
                "delivery_slot_id": slot.id,
                "order_type": "individual",
                "subtotal": float(order.subtotal),
                "delivery_fee": float(order.delivery_fee),
                "discount": 0,
                "total_amount": float(order.total_amount),
                "status": "confirmed",
                "pricing_status": "final",
                "payment_status": "simulated",
                "credit_redemption_available":
                    restaurant.accepts_syncpass
            }

            db.commit()

            return result

        # Find compatible open circles.

        circles = db.scalars(
            select(SyncCircle)
            .where(
                SyncCircle.campus_id == student.campus_id,
                SyncCircle.restaurant_id == restaurant_id,
                SyncCircle.delivery_slot_id == slot.id,
                SyncCircle.status == "open",
                SyncCircle.expires_at > now
            )
            .order_by(SyncCircle.created_at)
            .with_for_update()
        ).all()

        selected_circle = None
        highest_member_count = -1

        # Prefer the fullest compatible circle
        # to consolidate demand efficiently.

        for circle in circles:

            orders = get_circle_orders(db, circle.id)

            members = {
                order.student_id for order in orders
            }

            member_count = len(members)

            if student_id in members:
                continue

            if member_count >= circle.maximum_members:
                continue

            if member_count > highest_member_count:

                selected_circle = circle

                highest_member_count = member_count

        # Create a circle if no suitable one exists.

        created_new_circle = False

        if selected_circle is None:

            delivery_start = datetime.combine(
                slot.delivery_date,
                slot.start_time,
                tzinfo=IST
            )

            travel_minutes = (
                (restaurant.distance_km or 0) / 15
            ) * 60

            lead_time = (
                (restaurant.preparation_time_minutes or 20)
                + travel_minutes
                + 5
            )

            cutoff_minutes = max(30, lead_time)

            expires_at = (
                delivery_start
                - timedelta(minutes=cutoff_minutes)
            ).astimezone(timezone.utc)

            if expires_at <= now:

                raise ValueError(
                    "Order pooling cutoff has passed"
                )

            selected_circle = SyncCircle(
                campus_id=student.campus_id,
                restaurant_id=restaurant_id,
                delivery_slot_id=slot.id,
                minimum_members=MINIMUM_MEMBERS,
                maximum_members=MAXIMUM_MEMBERS,
                total_delivery_fee=restaurant.base_delivery_fee,
                status="open",
                expires_at=expires_at
            )

            db.add(selected_circle)
            db.flush()

            created_new_circle = True

        # Create independent student order.

        order = Order(
            student_id=student_id,
            restaurant_id=restaurant_id,
            delivery_slot_id=slot.id,
            circle_id=selected_circle.id,
            order_type="pooled",
            subtotal=money(subtotal),
            delivery_fee=restaurant.base_delivery_fee,
            discount=Decimal("0"),
            credits_used=Decimal("0"),
            total_amount=money(
                subtotal + restaurant.base_delivery_fee
            ),
            status="pending",
            payment_status="simulated"
        )

        db.add(order)
        db.flush()

        for menu_item, quantity in validated_items:

            db.add(
                OrderItem(
                    order_id=order.id,
                    menu_item_id=menu_item.id,
                    quantity=quantity,
                    unit_price=menu_item.price
                )
            )

        db.flush()

        # Recalculate pricing for everyone.

        recalculate_circle(
            db,
            selected_circle
        )

        summary = get_circle_summary(
            db,
            selected_circle
        )

        result = {

            "module": "SyncCircles",

            "message": (
                "New circle created"
                if created_new_circle
                else "Automatically matched to existing circle"
            ),

            "order_id": order.id,

            "created_new_circle": created_new_circle,

            "your_order": next(
                entry for entry in summary["orders"]
                if entry["order_id"] == order.id
            ),

            "circle": summary
        }

        db.commit()

        return result

    except Exception:

        db.rollback()

        raise


# ==========================================
# 5. LIST AVAILABLE CIRCLES
# ==========================================

def list_active_circles(
    db: Session,
    campus_id: int
):

    now = datetime.now(timezone.utc)

    circles = db.scalars(
        select(SyncCircle)
        .where(
            SyncCircle.campus_id == campus_id,
            SyncCircle.status == "open",
            SyncCircle.expires_at > now
        )
        .order_by(SyncCircle.expires_at)
    ).all()

    summaries = [
        get_circle_summary(db, circle)
        for circle in circles
    ]

    available = [
        summary for summary in summaries
        if summary["accepting_orders"]
    ]

    # Public demo listing excludes individual
    # student order details.

    for summary in available:
        summary.pop("orders", None)

    return {
        "module": "SyncCircles",
        "campus_id": campus_id,
        "total_active_circles": len(available),
        "circles": available
    }


from pydantic import BaseModel, Field


class PooledOrderItem(BaseModel):

    menu_item_id: int = Field(gt=0)

    quantity: int = Field(
        gt=0,
        le=20
    )


class PooledOrderRequest(BaseModel):

    student_id: int = Field(gt=0)

    restaurant_id: int = Field(gt=0)

    delivery_slot_id: int = Field(gt=0)

    items: list[PooledOrderItem] = Field(
        min_length=1,
        max_length=20
    )


# ==========================================
# 6. FINALIZE CIRCLE
# ==========================================

def finalize_circle(db: Session, circle_id: int):

    try:

        existing = db.get(SyncCircle, circle_id)

        if not existing:
            raise ValueError("Circle not found")

        # Follow the same lock order as pooled ordering:
        # delivery slot first, then circle.

        slot = db.scalars(
            select(DeliverySlot)
            .where(
                DeliverySlot.id == existing.delivery_slot_id
            )
            .with_for_update()
        ).first()

        if not slot:
            raise ValueError("Delivery slot not found")

        circle = db.scalars(
            select(SyncCircle)
            .where(SyncCircle.id == circle_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        ).first()

        if not circle:
            raise ValueError("Circle not found")

        # Idempotent finalization.

        if circle.status == "finalized":

            result = {
                "module": "SyncCircles",
                "message": "Circle already finalized",
                "circle": get_circle_summary(db, circle)
            }

            db.commit()
            return result

        if circle.status != "open":
            raise ValueError("Circle cannot be finalized")

        orders = get_circle_orders(db, circle.id)

        if not orders:
            raise ValueError("Circle contains no pending orders")

        member_count = len({
            order.student_id for order in orders
        })

        if member_count < circle.minimum_members:
            raise ValueError(
                "Minimum pooling threshold not reached"
            )

        if member_count > circle.maximum_members:
            raise ValueError(
                "Circle exceeds maximum capacity"
            )

        # Reuse the existing pricing engine.

        recalculate_circle(db, circle)

        # Lock final prices by confirming orders.

        for order in orders:

            order.status = "confirmed"
            order.payment_status = "simulated"

        circle.status = "finalized"

        db.flush()

        summary = get_circle_summary(db, circle)

        result = {
            "module": "SyncCircles",
            "message": "Circle finalized successfully",
            "confirmed_orders": len(orders),
            "pooling_unlocked": True,
            "circle": summary,
            "payment_status": "simulated"
        }

        db.commit()

        return result

    except Exception:

        db.rollback()
        raise
