from datetime import datetime, timedelta, time, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import select, func, insert

from database import SessionLocal

from models import (
    Campus,
    Student,
    Restaurant,
    MenuItem,
    DeliverySlot,
    Order,
    OrderItem
)


IST = ZoneInfo("Asia/Kolkata")

CAMPUS_ID = 1

HISTORY_DAYS = 28

DEMO_EMAIL = "forecast.synthetic@campussync.example"

WINDOWS = [
    (time(12, 30), time(13, 0)),
    (time(17, 15), time(17, 45))
]


def seed_forecast_history():

    db = SessionLocal()

    created_slots = 0
    created_orders = 0

    try:

        campus = db.scalar(
            select(Campus)
            .where(Campus.id == CAMPUS_ID)
            .with_for_update()
        )

        if not campus:
            raise ValueError("Demo campus not found")

        today = datetime.now(IST).date()

        student = db.scalar(
            select(Student).where(
                Student.email == DEMO_EMAIL
            )
        )

        if not student:

            student = Student(
                campus_id=CAMPUS_ID,
                name="Synthetic Forecast Profile",
                email=DEMO_EMAIL,
                department="Demo",
                semester=5,
                dietary_preference="vegetarian",
                preferred_delivery_point="Main Gate"
            )

            db.add(student)
            db.flush()

        restaurants = db.scalars(
            select(Restaurant)
            .where(
                Restaurant.campus_id == CAMPUS_ID,
                Restaurant.is_active.is_(True)
            )
            .order_by(Restaurant.id)
            .limit(3)
        ).all()

        restaurant_items = []

        for restaurant in restaurants:

            item = db.scalar(
                select(MenuItem)
                .where(
                    MenuItem.restaurant_id == restaurant.id,
                    MenuItem.is_available.is_(True),
                    MenuItem.price >= restaurant.minimum_order
                )
                .order_by(MenuItem.id)
                .limit(1)
            )

            if item:
                restaurant_items.append(
                    (restaurant, item)
                )

        if not restaurant_items:
            raise ValueError("No eligible demo menu items")

        for offset in range(1, HISTORY_DAYS + 1):

            print(
                f"Generating historical day {offset}/{HISTORY_DAYS}",
                flush=True
            )

            historical_date = today - timedelta(
                days=offset
            )

            weekday = historical_date.weekday()

            week = (offset - 1) // 7

            for window_index, window in enumerate(WINDOWS):

                start_time, end_time = window

                slot = db.scalar(
                    select(DeliverySlot)
                    .where(
                        DeliverySlot.campus_id == CAMPUS_ID,
                        DeliverySlot.delivery_date == historical_date,
                        DeliverySlot.start_time == start_time,
                        DeliverySlot.end_time == end_time,
                        DeliverySlot.delivery_point == "Main Gate"
                    )
                    .order_by(DeliverySlot.id)
                    .limit(1)
                )

                if not slot:

                    slot = DeliverySlot(
                        campus_id=CAMPUS_ID,
                        delivery_date=historical_date,
                        start_time=start_time,
                        end_time=end_time,
                        delivery_point="Main Gate",
                        max_orders=30,
                        is_active=True
                    )

                    db.add(slot)
                    db.flush()

                    created_slots += 1

                for index, pair in enumerate(restaurant_items):

                    restaurant, item = pair

                    # Deterministic synthetic demand:
                    # stronger weekday lunch demand,
                    # lower evening and weekend demand.

                    if window_index == 0:

                        target_orders = (
                            8 - index * 2
                            + (weekday + week) % 3
                        )

                    else:

                        target_orders = (
                            4 - index
                            + (weekday + week) % 2
                        )

                    if weekday >= 5:

                        target_orders = max(
                            1,
                            target_orders // 2
                        )

                    existing = db.scalar(
                        select(func.count(Order.id))
                        .where(
                            Order.student_id == student.id,
                            Order.restaurant_id == restaurant.id,
                            Order.delivery_slot_id == slot.id
                        )
                    ) or 0

                    total_slot_orders = db.scalar(
                        select(func.count(Order.id))
                        .where(
                            Order.delivery_slot_id == slot.id,
                            Order.status.notin_([
                                "cancelled",
                                "failed"
                            ])
                        )
                    ) or 0

                    missing = min(
                        max(0, target_orders - existing),
                        max(
                            0,
                            slot.max_orders - total_slot_orders
                        )
                    )

                    food_price = Decimal(str(item.price))

                    delivery_fee = Decimal(
                        str(restaurant.base_delivery_fee)
                    )

                    created_at = (
                        datetime.combine(
                            historical_date,
                            start_time,
                            tzinfo=IST
                        ) - timedelta(minutes=45)
                    ).astimezone(timezone.utc)

                    order_rows = [
                        {
                            "student_id": student.id,
                            "restaurant_id": restaurant.id,
                            "delivery_slot_id": slot.id,
                            "circle_id": None,
                            "order_type": "individual",
                            "subtotal": food_price,
                            "delivery_fee": delivery_fee,
                            "discount": Decimal("0"),
                            "credits_used": Decimal("0"),
                            "total_amount": food_price + delivery_fee,
                            "status": "delivered",
                            "payment_status": "simulated",
                            "created_at": created_at
                        }
                        for _ in range(missing)
                    ]

                    order_ids = db.scalars(
                        insert(Order).returning(Order.id),
                        order_rows
                    ).all()

                    item_rows = [
                        {
                            "order_id": order_id,
                            "menu_item_id": item.id,
                            "quantity": 1,
                            "unit_price": food_price
                        }
                        for order_id in order_ids
                    ]

                    db.execute(
                        insert(OrderItem),
                        item_rows
                    )

                    created_orders += len(order_ids)

        db.commit()

        print("=" * 50)
        print("SYNTHETIC FORECAST DATASET GENERATED")
        print("=" * 50)

        print(f"Campus: {CAMPUS_ID}")
        print(f"History days: {HISTORY_DAYS}")
        print(f"Restaurants: {len(restaurant_items)}")
        print(f"New historical slots: {created_slots}")
        print(f"New synthetic orders: {created_orders}")
        print(f"Synthetic profile ID: {student.id}")

        print("=" * 50)

    except (Exception, KeyboardInterrupt):

        db.rollback()
        raise

    finally:

        db.close()


if __name__ == "__main__":

    seed_forecast_history()