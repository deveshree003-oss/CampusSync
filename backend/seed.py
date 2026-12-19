
import random

from datetime import (
    datetime, date, time, timedelta, timezone
)
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import select, func

from database import SessionLocal

from models import (
    Campus,
    Student,
    TimetableSlot,
    Restaurant,
    MenuItem,
    DeliverySlot,
    SyncCircle,
    Order,
    OrderItem,
    CollectiveTier,
    MealPlan,
    Subscription,
    CreditTransaction,
    StudentBudget,
    ExamSchedule
)

random.seed(42)

IST = ZoneInfo("Asia/Kolkata")
TODAY = datetime.now(IST).date()


def seed_database():

    db = SessionLocal()

    try:

        # Prevent accidental duplicate seeding
        existing = db.scalar(
            select(Campus).where(
                Campus.name == "CampusSync Demo Campus"
            )
        )

        if existing:
            print("Demo dataset already exists.")
            return

        # =====================================
        # 1. CAMPUS
        # =====================================

        campus = Campus(
            name="CampusSync Demo Campus",
            city="Nagpur",
            address="Demo University Campus",
            latitude=21.1458,
            longitude=79.0882,
            delivery_radius_km=3.0,
            is_active=True
        )

        db.add(campus)
        db.flush()

        print("Campus created.")

        # =====================================
        # 2. STUDENTS
        # =====================================

        departments = [
            "Computer Science",
            "Electrical Engineering",
            "Mechanical Engineering",
            "Civil Engineering",
            "Electronics Engineering"
        ]

        delivery_points = [
            "Main Gate",
            "Central Library",
            "Academic Block",
            "Hostel Gate"
        ]

        students = []

        for i in range(1, 21):

            student = Student(
                campus_id=campus.id,
                name=f"Demo Student {i:02}",
                email=f"student{i}@example.com",
                department=random.choice(departments),
                semester=random.choice([3, 5, 7]),
                dietary_preference=random.choice([
                    "vegetarian",
                    "non-vegetarian"
                ]),
                preferred_delivery_point=random.choice(
                    delivery_points
                )
            )

            db.add(student)
            students.append(student)

        db.flush()

        print("20 students created.")

        # =====================================
        # 3. TIMETABLES
        # Monday = 0, Sunday = 6
        # =====================================

        subjects = [
            "Database Management Systems",
            "Computer Networks",
            "Operating Systems",
            "Engineering Mathematics",
            "Project Laboratory"
        ]

        timetable_count = 0

        for student in students:

            for day in range(5):

                start_hour = random.choice([10, 11, 12])

                slot = TimetableSlot(
                    student_id=student.id,
                    day_of_week=day,
                    subject=random.choice(subjects),
                    start_time=time(start_hour, 0),
                    end_time=time(start_hour + 2, 0),
                    slot_type="lecture",
                    location="Academic Block"
                )

                db.add(slot)
                timetable_count += 1

        print(f"{timetable_count} timetable slots created.")

        # =====================================
        # 4. RESTAURANTS AND MENUS
        # =====================================

        restaurant_data = [
            (
                "Campus Tiffin Co.",
                "Indian",
                4.4, 0.8,
                [
                    ("Mini Thali", 79),
                    ("Special Thali", 119),
                    ("Dal Rice", 69),
                    ("Paneer Meal", 129),
                    ("Rajma Rice", 89)
                ]
            ),
            (
                "The Noodle Lab",
                "Indo-Chinese",
                4.2, 1.4,
                [
                    ("Veg Noodles", 99),
                    ("Fried Rice", 109),
                    ("Manchurian", 119),
                    ("Chinese Combo", 149),
                    ("Schezwan Rice", 129)
                ]
            ),
            (
                "Green Bowl",
                "Healthy Food",
                4.5, 1.8,
                [
                    ("Protein Bowl", 149),
                    ("Tofu Bowl", 139),
                    ("Garden Salad", 99),
                    ("Paneer Wrap", 119),
                    ("Buddha Bowl", 159)
                ]
            ),
            (
                "Chai & Chapters",
                "Cafe",
                4.3, 0.5,
                [
                    ("Masala Chai", 25),
                    ("Cold Coffee", 79),
                    ("Veg Sandwich", 69),
                    ("Poha", 39),
                    ("Samosa Combo", 49)
                ]
            ),
            (
                "Pizza Junction",
                "Italian",
                4.1, 2.2,
                [
                    ("Margherita Pizza", 129),
                    ("Farmhouse Pizza", 179),
                    ("Garlic Bread", 89),
                    ("Pasta", 139),
                    ("Pizza Combo", 209)
                ]
            ),
            (
                "Daily Mess Kitchen",
                "Homestyle",
                4.4, 1.0,
                [
                    ("Daily Thali", 79),
                    ("Dal Khichdi", 69),
                    ("Roti Sabzi Combo", 89),
                    ("Rice Curry", 79),
                    ("Premium Thali", 109)
                ]
            )
        ]

        restaurants = []
        restaurant_menus = {}

        for name, cuisine, rating, distance, items in restaurant_data:

            restaurant = Restaurant(
                campus_id=campus.id,
                name=name,
                cuisine=cuisine,
                rating=rating,
                distance_km=distance,
                preparation_time_minutes=random.randint(10, 25),
                base_delivery_fee=random.choice([25, 30, 35]),
                minimum_order=0,
                opening_time=time(8, 0),
                closing_time=time(22, 0),
                accepts_collective=True,
                accepts_syncpass=True,
                is_active=True
            )

            db.add(restaurant)
            db.flush()

            restaurants.append(restaurant)
            restaurant_menus[restaurant.id] = []

            for item_name, price in items:

                item = MenuItem(
                    restaurant_id=restaurant.id,
                    name=item_name,
                    description=f"Freshly prepared {item_name}",
                    category="Food",
                    price=Decimal(str(price)),
                    is_vegetarian=True,
                    is_available=True,
                    preparation_time_minutes=15
                )

                db.add(item)
                restaurant_menus[restaurant.id].append(item)

        db.flush()

        print("6 restaurants and 30 menu items created.")

        # =====================================
        # 5. DELIVERY WINDOWS
        # =====================================

        delivery_slots = []

        for day in range(7):

            delivery_date = TODAY + timedelta(days=day)

            for hour in [12, 14]:

                slot = DeliverySlot(
                    campus_id=campus.id,
                    delivery_date=delivery_date,
                    start_time=time(hour, 0),
                    end_time=time(hour, 30),
                    delivery_point="Main Gate",
                    max_orders=30,
                    is_active=True
                )

                db.add(slot)
                delivery_slots.append(slot)

        db.flush()

        print("14 delivery windows created.")

        # =====================================
        # 6. SYNCCOLLECTIVE DISCOUNT TIERS
        # =====================================

        for restaurant in restaurants:

            item = restaurant_menus[restaurant.id][0]

            for quantity, discount in [
                (3, 5),
                (5, 10),
                (10, 15)
            ]:

                tier = CollectiveTier(
                    restaurant_id=restaurant.id,
                    menu_item_id=item.id,
                    minimum_quantity=quantity,
                    discount_percentage=Decimal(str(discount)),
                    is_active=True
                )

                db.add(tier)

        print("18 collective discount tiers created.")

        # =====================================
        # 7. SYNCPASS MEAL PLANS
        # =====================================

        plan_data = [
            ("Lite Pass", 499, 550, 15),
            ("Campus Pass", 999, 1150, 30),
            ("Universal Mess Pass", 1999, 2400, 30)
        ]

        plans = []

        for name, price, credits, validity in plan_data:

            plan = MealPlan(
                campus_id=campus.id,
                name=name,
                description=f"Flexible multi-restaurant {name}",
                price=Decimal(str(price)),
                total_credits=Decimal(str(credits)),
                validity_days=validity,
                is_active=True
            )

            db.add(plan)
            plans.append(plan)

        db.flush()

        print("3 meal plans created.")

        # =====================================
        # 8. SUBSCRIPTIONS AND CREDIT LEDGER
        # =====================================

        for student in students[:5]:

            plan = random.choice(plans)

            subscription = Subscription(
                student_id=student.id,
                meal_plan_id=plan.id,
                start_date=TODAY,
                expiry_date=TODAY + timedelta(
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
                description="Initial demo credit allocation"
            )

            db.add(transaction)

        print("5 subscriptions and credit ledgers created.")

        # =====================================
        # 9. MONTHLY STUDENT BUDGETS
        # =====================================

        for student in students:

            budget = StudentBudget(
                student_id=student.id,
                monthly_limit=random.choice([
                    1500, 2000, 2500, 3000, 4000
                ]),
                month=TODAY.month,
                year=TODAY.year
            )

            db.add(budget)

        print("20 student budgets created.")

        # =====================================
        # 10. EXAM SCHEDULES
        # =====================================

        for student in students[:3]:

            for offset in [2, 4]:

                exam = ExamSchedule(
                    student_id=student.id,
                    subject=random.choice(subjects),
                    exam_date=TODAY + timedelta(days=offset),
                    start_time=time(10, 0),
                    end_time=time(13, 0),
                    priority=5
                )

                db.add(exam)

        print("6 exam schedules created.")

        # =====================================
        # 11. HISTORICAL ORDERS
        # =====================================

        for i in range(60):

            student = random.choice(students)
            restaurant = random.choice(restaurants)

            item = random.choice(
                restaurant_menus[restaurant.id]
            )

            quantity = random.choice([1, 1, 1, 2])

            subtotal = item.price * quantity
            delivery_fee = restaurant.base_delivery_fee

            order_date = TODAY - timedelta(
                days=random.randint(1, 14)
            )

            order_time = datetime.combine(
                order_date,
                time(random.choice([12, 13, 14]), 0),
                tzinfo=IST
            ).astimezone(timezone.utc)

            order = Order(
                student_id=student.id,
                restaurant_id=restaurant.id,
                order_type="individual",
                subtotal=subtotal,
                delivery_fee=delivery_fee,
                discount=Decimal("0"),
                credits_used=Decimal("0"),
                total_amount=subtotal + delivery_fee,
                status="delivered",
                payment_status="simulated",
                created_at=order_time
            )

            db.add(order)
            db.flush()

            order_item = OrderItem(
                order_id=order.id,
                menu_item_id=item.id,
                quantity=quantity,
                unit_price=item.price
            )

            db.add(order_item)

        print("60 historical orders created.")

        # =====================================
        # 12. ACTIVE SYNC CIRCLE
        # =====================================

        restaurant = restaurants[0]
        slot = delivery_slots[2]

        circle = SyncCircle(
            campus_id=campus.id,
            restaurant_id=restaurant.id,
            delivery_slot_id=slot.id,
            minimum_members=3,
            maximum_members=10,
            total_delivery_fee=restaurant.base_delivery_fee,
            status="open",
            expires_at=datetime.combine(
                slot.delivery_date,
                time(11, 30),
                tzinfo=IST
            ).astimezone(timezone.utc)
        )

        db.add(circle)
        db.flush()

        # Two students already have pending orders.
        # A third student can trigger successful pooling.

        item = restaurant_menus[restaurant.id][0]

        for student in students[:2]:

            order = Order(
                student_id=student.id,
                restaurant_id=restaurant.id,
                delivery_slot_id=slot.id,
                circle_id=circle.id,
                order_type="pooled",
                subtotal=item.price,
                delivery_fee=restaurant.base_delivery_fee,
                discount=Decimal("0"),
                credits_used=Decimal("0"),
                total_amount=(
                    item.price + restaurant.base_delivery_fee
                ),
                status="pending",
                payment_status="simulated"
            )

            db.add(order)
            db.flush()

            db.add(
                OrderItem(
                    order_id=order.id,
                    menu_item_id=item.id,
                    quantity=1,
                    unit_price=item.price
                )
            )

        print("1 active SyncCircle with 2 pending orders created.")

        # Save everything together
        db.commit()

        print("\n====================================")
        print("CampusSync database seeded successfully!")
        print("====================================")

    except Exception:

        db.rollback()
        raise

    finally:

        db.close()


if __name__ == "__main__":
    seed_database()
