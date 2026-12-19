
from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Float, Boolean,
    ForeignKey, DateTime, Date, Time, Text,
    Numeric, CheckConstraint, UniqueConstraint
)

from database import Base


def utc_now():
    return datetime.now(timezone.utc)


# ==========================================
# 1. CAMPUS MICRO-MARKETS
# ==========================================

class Campus(Base):
    __tablename__ = "campuses"

    id = Column(Integer, primary_key=True)
    name = Column(String(150), nullable=False)
    city = Column(String(100), nullable=False)
    address = Column(Text)
    latitude = Column(Float)
    longitude = Column(Float)
    delivery_radius_km = Column(Float, default=3.0)
    is_active = Column(Boolean, default=True)


# ==========================================
# 2. STUDENT PROFILES
# ==========================================

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True)

    campus_id = Column(
        Integer, ForeignKey("campuses.id"),
        nullable=False, index=True
    )

    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    department = Column(String(100))
    semester = Column(Integer)
    dietary_preference = Column(String(50), default="vegetarian")
    preferred_delivery_point = Column(String(150))
    created_at = Column(DateTime(timezone=True), default=utc_now)


# ==========================================
# 3. SYNCSCAN - TIMETABLE
# ==========================================

class TimetableSlot(Base):
    __tablename__ = "timetable_slots"

    id = Column(Integer, primary_key=True)

    student_id = Column(
        Integer, ForeignKey("students.id"),
        nullable=False, index=True
    )

    day_of_week = Column(Integer, nullable=False)
    subject = Column(String(100), nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    slot_type = Column(String(30), default="lecture")
    location = Column(String(100))

    __table_args__ = (
        CheckConstraint("day_of_week BETWEEN 0 AND 6"),
        CheckConstraint("end_time > start_time"),
    )


# ==========================================
# 4. RESTAURANT PARTNERS
# ==========================================

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(Integer, primary_key=True)

    campus_id = Column(
        Integer, ForeignKey("campuses.id"),
        nullable=False, index=True
    )

    name = Column(String(150), nullable=False)
    cuisine = Column(String(100))
    rating = Column(Float, default=0.0)
    distance_km = Column(Float)
    preparation_time_minutes = Column(Integer, default=20)
    base_delivery_fee = Column(Numeric(10, 2), default=30)
    minimum_order = Column(Numeric(10, 2), default=0)
    opening_time = Column(Time)
    closing_time = Column(Time)
    accepts_collective = Column(Boolean, default=True)
    accepts_syncpass = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)


# ==========================================
# 5. RESTAURANT MENU
# ==========================================

class MenuItem(Base):
    __tablename__ = "menu_items"

    id = Column(Integer, primary_key=True)

    restaurant_id = Column(
        Integer, ForeignKey("restaurants.id"),
        nullable=False, index=True
    )

    name = Column(String(150), nullable=False)
    description = Column(Text)
    category = Column(String(50))
    price = Column(Numeric(10, 2), nullable=False)
    is_vegetarian = Column(Boolean, default=True)
    is_available = Column(Boolean, default=True)
    preparation_time_minutes = Column(Integer, default=15)
    image_url = Column(Text)

    __table_args__ = (
        CheckConstraint("price >= 0"),
    )


# ==========================================
# 6. SYNCPULSE - DELIVERY WINDOWS
# ==========================================

class DeliverySlot(Base):
    __tablename__ = "delivery_slots"

    id = Column(Integer, primary_key=True)

    campus_id = Column(
        Integer, ForeignKey("campuses.id"),
        nullable=False, index=True
    )

    delivery_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    delivery_point = Column(String(150), nullable=False)
    max_orders = Column(Integer, default=30)
    is_active = Column(Boolean, default=True)

    __table_args__ = (
        CheckConstraint("end_time > start_time"),
        CheckConstraint("max_orders > 0"),
    )


# ==========================================
# 7. SYNCCIRCLES - ORDER POOLING
# ==========================================

class SyncCircle(Base):
    __tablename__ = "sync_circles"

    id = Column(Integer, primary_key=True)

    campus_id = Column(
        Integer, ForeignKey("campuses.id"),
        nullable=False
    )

    restaurant_id = Column(
        Integer, ForeignKey("restaurants.id"),
        nullable=False
    )

    delivery_slot_id = Column(
        Integer, ForeignKey("delivery_slots.id"),
        nullable=False
    )

    minimum_members = Column(Integer, default=3)
    maximum_members = Column(Integer, default=10)

    total_delivery_fee = Column(Numeric(10, 2), default=30)
    status = Column(String(30), default="open")

    expires_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), default=utc_now)

    __table_args__ = (
        CheckConstraint("minimum_members > 0"),
        CheckConstraint("maximum_members >= minimum_members"),
    )


# ==========================================
# 8. STUDENT ORDERS
# ==========================================

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True)

    student_id = Column(
        Integer, ForeignKey("students.id"),
        nullable=False, index=True
    )

    restaurant_id = Column(
        Integer, ForeignKey("restaurants.id"),
        nullable=False
    )

    delivery_slot_id = Column(
        Integer, ForeignKey("delivery_slots.id"),
        nullable=True
    )

    circle_id = Column(
        Integer, ForeignKey("sync_circles.id"),
        nullable=True, index=True
    )

    order_type = Column(String(30), default="individual")
    subtotal = Column(Numeric(10, 2), default=0)
    delivery_fee = Column(Numeric(10, 2), default=0)
    discount = Column(Numeric(10, 2), default=0)
    credits_used = Column(Numeric(10, 2), default=0)
    total_amount = Column(Numeric(10, 2), default=0)

    status = Column(String(30), default="pending")
    payment_status = Column(String(30), default="simulated")
    created_at = Column(DateTime(timezone=True), default=utc_now)


# ==========================================
# 9. ORDER ITEMS
# ==========================================

class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True)

    order_id = Column(
        Integer, ForeignKey("orders.id"),
        nullable=False, index=True
    )

    menu_item_id = Column(
        Integer, ForeignKey("menu_items.id"),
        nullable=False
    )

    quantity = Column(Integer, default=1, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)

    __table_args__ = (
        CheckConstraint("quantity > 0"),
        CheckConstraint("unit_price >= 0"),
    )


# ==========================================
# 10. SYNCCOLLECTIVE - VOLUME PRICING
# ==========================================

class CollectiveTier(Base):
    __tablename__ = "collective_tiers"

    id = Column(Integer, primary_key=True)

    restaurant_id = Column(
        Integer, ForeignKey("restaurants.id"),
        nullable=False
    )

    menu_item_id = Column(
        Integer, ForeignKey("menu_items.id"),
        nullable=False
    )

    minimum_quantity = Column(Integer, nullable=False)
    discount_percentage = Column(Numeric(5, 2), nullable=False)
    is_active = Column(Boolean, default=True)

    __table_args__ = (
        CheckConstraint("minimum_quantity > 0"),
        CheckConstraint("discount_percentage BETWEEN 0 AND 100"),
        UniqueConstraint("menu_item_id", "minimum_quantity"),
    )


# ==========================================
# 11. SYNCPASS - MEAL PLANS
# ==========================================

class MealPlan(Base):
    __tablename__ = "meal_plans"

    id = Column(Integer, primary_key=True)

    campus_id = Column(
        Integer, ForeignKey("campuses.id"),
        nullable=False
    )

    name = Column(String(100), nullable=False)
    description = Column(Text)
    price = Column(Numeric(10, 2), nullable=False)
    total_credits = Column(Numeric(10, 2), nullable=False)
    validity_days = Column(Integer, default=30)
    is_active = Column(Boolean, default=True)

    __table_args__ = (
        CheckConstraint("price >= 0"),
        CheckConstraint("total_credits > 0"),
        CheckConstraint("validity_days > 0"),
    )


# ==========================================
# 12. STUDENT SUBSCRIPTIONS
# ==========================================

class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True)

    student_id = Column(
        Integer, ForeignKey("students.id"),
        nullable=False, index=True
    )

    meal_plan_id = Column(
        Integer, ForeignKey("meal_plans.id"),
        nullable=False
    )

    start_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=False)
    status = Column(String(30), default="active")

    __table_args__ = (
        CheckConstraint("expiry_date >= start_date"),
    )


# ==========================================
# 13. SYNCCREDITS - CREDIT LEDGER
# ==========================================

class CreditTransaction(Base):
    __tablename__ = "credit_transactions"

    id = Column(Integer, primary_key=True)

    subscription_id = Column(
        Integer, ForeignKey("subscriptions.id"),
        nullable=False, index=True
    )

    order_id = Column(
        Integer, ForeignKey("orders.id"),
        nullable=True
    )

    amount = Column(Numeric(10, 2), nullable=False)
    transaction_type = Column(String(30), nullable=False)
    description = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    __table_args__ = (
        CheckConstraint("amount <> 0"),
    )


# ==========================================
# 14. SYNCBUDGET - STUDENT BUDGET
# ==========================================

class StudentBudget(Base):
    __tablename__ = "student_budgets"

    id = Column(Integer, primary_key=True)

    student_id = Column(
        Integer, ForeignKey("students.id"),
        nullable=False, index=True
    )

    monthly_limit = Column(Numeric(10, 2), nullable=False)
    month = Column(Integer, nullable=False)
    year = Column(Integer, nullable=False)

    __table_args__ = (
        UniqueConstraint("student_id", "month", "year"),
        CheckConstraint("month BETWEEN 1 AND 12"),
        CheckConstraint("monthly_limit >= 0"),
    )


# ==========================================
# 15. SYNCFOCUS - EXAM SCHEDULE
# ==========================================

class ExamSchedule(Base):
    __tablename__ = "exam_schedules"

    id = Column(Integer, primary_key=True)

    student_id = Column(
        Integer, ForeignKey("students.id"),
        nullable=False, index=True
    )

    subject = Column(String(100), nullable=False)
    exam_date = Column(Date, nullable=False)
    start_time = Column(Time)
    end_time = Column(Time)
    priority = Column(Integer, default=3)

    __table_args__ = (
        CheckConstraint("priority BETWEEN 1 AND 5"),
    )
