from collections import defaultdict
from datetime import datetime, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import select

from models import (
    Student,
    Restaurant,
    Order,
    DeliverySlot,
    SyncCircle,
    Subscription
)

from services.sync_collective import money


IST = ZoneInfo("Asia/Kolkata")


def analyse_micro_market(db, campus_id, days=30):

    today = datetime.now(IST).date()
    start_date = today - timedelta(days=days - 1)

    students = db.scalars(
        select(Student).where(
            Student.campus_id == campus_id
        )
    ).all()

    restaurants = db.scalars(
        select(Restaurant).where(
            Restaurant.campus_id == campus_id,
            Restaurant.is_active.is_(True)
        )
    ).all()

    student_ids = [student.id for student in students]

    restaurant_ids = [
        restaurant.id for restaurant in restaurants
    ]

    restaurant_map = {
        restaurant.id: restaurant
        for restaurant in restaurants
    }

    all_orders = db.scalars(
        select(Order).where(
            Order.student_id.in_(student_ids),
            Order.restaurant_id.in_(restaurant_ids),
            Order.status.in_([
                "confirmed",
                "delivered",
                "completed"
            ])
        )
    ).all()

    orders = [
        order for order in all_orders
        if start_date
        <= order.created_at.astimezone(IST).date()
        <= today
    ]

    total_order_value = Decimal("0")
    total_food_value = Decimal("0")
    total_delivery_fees = Decimal("0")
    total_savings = Decimal("0")

    active_students = set()

    restaurant_stats = defaultdict(
        lambda: {
            "orders": 0,
            "food_value": Decimal("0"),
            "student_savings": Decimal("0")
        }
    )

    daily_demand = defaultdict(int)
    hourly_demand = defaultdict(int)

    # =====================================
    # ORDER AND RESTAURANT ANALYTICS
    # =====================================

    for order in orders:

        restaurant = restaurant_map[
            order.restaurant_id
        ]

        active_students.add(order.student_id)

        order_value = money(order.total_amount)
        delivery_fee = money(order.delivery_fee)
        discount = money(order.discount or 0)

        food_value = money(
            order_value - delivery_fee
        )

        delivery_savings = max(
            Decimal("0"),
            money(restaurant.base_delivery_fee)
            - delivery_fee
        )

        savings = discount + delivery_savings

        total_order_value += order_value
        total_food_value += food_value
        total_delivery_fees += delivery_fee
        total_savings += savings

        stats = restaurant_stats[restaurant.id]

        stats["orders"] += 1
        stats["food_value"] += food_value
        stats["student_savings"] += savings

        order_date = (
            order.created_at
            .astimezone(IST)
            .date()
            .isoformat()
        )

        daily_demand[order_date] += 1

        slot = (
           db.get(
              DeliverySlot,
              order.delivery_slot_id
        )
           if order.delivery_slot_id is not None
           else None
    )

        if slot:

            hour = slot.start_time.strftime("%H:00")

            hourly_demand[hour] += 1

    # =====================================
    # POOLING ANALYTICS
    # =====================================

    circles = db.scalars(
        select(SyncCircle).where(
            SyncCircle.campus_id == campus_id
        )
    ).all()

    circle_map = {
        circle.id: circle
        for circle in circles
    }

    grouped_orders = defaultdict(list)

    for order in orders:

        circle_id = getattr(
            order, "circle_id", None
        )

        if circle_id in circle_map:

            grouped_orders[circle_id].append(order)

    pooled_orders = 0
    successful_circles = 0
    estimated_deliveries_avoided = 0

    for circle_id, members in grouped_orders.items():

        circle = circle_map[circle_id]

        unique_students = {
            order.student_id for order in members
        }

        if len(unique_students) >= circle.minimum_members:

            pooled_orders += len(members)

            successful_circles += 1

            estimated_deliveries_avoided += max(
                0, len(members) - 1
            )

    total_orders = len(orders)

    pooling_adoption = (
        pooled_orders / total_orders * 100
        if total_orders else 0
    )

    estimated_delivery_reduction = (
        estimated_deliveries_avoided
        / total_orders * 100
        if total_orders else 0
    )

    # =====================================
    # SUBSCRIPTION ANALYTICS
    # =====================================

    subscriptions = db.scalars(
        select(Subscription).where(
            Subscription.student_id.in_(student_ids),
            Subscription.status == "active",
            Subscription.start_date <= today,
            Subscription.expiry_date >= today
        )
    ).all()

    subscribers = {
        subscription.student_id
        for subscription in subscriptions
    }

    subscription_penetration = (
        len(subscribers) / len(students) * 100
        if students else 0
    )

    # =====================================
    # RESTAURANT PERFORMANCE
    # =====================================

    restaurant_performance = []

    for restaurant in restaurants:

        stats = restaurant_stats[restaurant.id]

        restaurant_performance.append({

            "restaurant_id": restaurant.id,

            "restaurant_name": restaurant.name,

            "total_orders": stats["orders"],

            "food_order_value": float(
                money(stats["food_value"])
            ),

            "student_savings": float(
                money(stats["student_savings"])
            ),

            "order_market_share": round(
                stats["orders"] / total_orders * 100,
                2
            ) if total_orders else 0
        })

    restaurant_performance.sort(
        key=lambda item: item["total_orders"],
        reverse=True
    )

    peak_hour = (
        max(hourly_demand, key=hourly_demand.get)
        if hourly_demand else None
    )

    # =====================================
    # BUSINESS RECOMMENDATIONS
    # =====================================

    recommendations = []

    if peak_hour:

        recommendations.append(
            f"Allocate additional delivery capacity "
            f"around {peak_hour}"
        )

    if total_orders and pooling_adoption < 30:

        recommendations.append(
            "Promote SyncCircles during high-demand windows"
        )

    if students and subscription_penetration < 20:

        recommendations.append(
            "Promote flexible SyncPass subscriptions"
        )

    if total_orders == 0:

        recommendations.append(
            "Insufficient confirmed order data for analysis"
        )

    return {

        "module": "MicroMarkets",

        "campus_id": campus_id,

        "analysis_period": {
            "start_date": start_date.isoformat(),
            "end_date": today.isoformat(),
            "days": days
        },

        "market_overview": {

            "registered_students": len(students),

            "active_ordering_students": len(
                active_students
            ),

            "restaurant_partners": len(restaurants),

            "total_orders": total_orders,

            "total_order_value": float(
                money(total_order_value)
            ),

            "total_food_order_value": float(
                money(total_food_value)
            ),

            "total_delivery_fees": float(
                money(total_delivery_fees)
            ),

            "average_order_value": float(
                money(total_order_value / total_orders)
            ) if total_orders else 0,

            "total_student_savings": float(
                money(total_savings)
            )
        },

        "pooling_analytics": {

            "successful_circles": successful_circles,

            "pooled_orders": pooled_orders,

            "pooling_adoption_percentage": round(
                pooling_adoption, 2
            ),

            "estimated_deliveries_avoided": (
                estimated_deliveries_avoided
            ),

            "estimated_delivery_reduction_percentage":
                round(estimated_delivery_reduction, 2)
        },

        "subscription_analytics": {

            "active_subscriptions": len(subscriptions),

            "unique_subscribers": len(subscribers),

            "subscription_penetration_percentage":
                round(subscription_penetration, 2)
        },

        "demand_analytics": {

            "peak_delivery_hour": peak_hour,

            "daily_demand": [
                {"date": day, "orders": count}
                for day, count in sorted(
                    daily_demand.items()
                )
            ],

            "hourly_demand": [
                {"hour": hour, "orders": count}
                for hour, count in sorted(
                    hourly_demand.items()
                )
            ]
        },

        "restaurant_performance": restaurant_performance,

        "business_recommendations": recommendations,

        "data_source": "CampusSync prototype database"
    }