
from datetime import datetime, timedelta
from collections import defaultdict
from math import ceil
from zoneinfo import ZoneInfo

from sqlalchemy import select

from models import (
    Restaurant,
    DeliverySlot,
    Order
)


IST = ZoneInfo("Asia/Kolkata")

MINIMUM_MEMBERS = 3
MAXIMUM_MEMBERS = 10
HISTORY_DAYS = 28


def predict_demand(db, campus_id, forecast_date):

    today = datetime.now(IST).date()

    if forecast_date < today:
        raise ValueError(
            "Forecast date cannot be in the past"
        )

    history_start = today - timedelta(
        days=HISTORY_DAYS
    )

    restaurants = db.scalars(
        select(Restaurant).where(
            Restaurant.campus_id == campus_id,
            Restaurant.is_active.is_(True)
        )
    ).all()

    upcoming_slots = db.scalars(
        select(DeliverySlot).where(
            DeliverySlot.campus_id == campus_id,
            DeliverySlot.delivery_date == forecast_date,
            DeliverySlot.is_active.is_(True)
        )
    ).all()

    historical_slots = db.scalars(
        select(DeliverySlot).where(
            DeliverySlot.campus_id == campus_id,
            DeliverySlot.delivery_date >= history_start,
            DeliverySlot.delivery_date < today
        )
    ).all()

    historical_slots = [
        slot for slot in historical_slots
        if slot.delivery_date.weekday()
        == forecast_date.weekday()
    ]

    historical_ids = [
        slot.id for slot in historical_slots
    ]

    upcoming_ids = [
        slot.id for slot in upcoming_slots
    ]

    relevant_ids = historical_ids + upcoming_ids

    orders = db.scalars(
        select(Order).where(
            Order.delivery_slot_id.in_(relevant_ids),
            Order.status.notin_([
                "cancelled", "failed"
            ])
        )
    ).all()

    order_counts = defaultdict(int)

    for order in orders:

        key = (
            order.restaurant_id,
            order.delivery_slot_id
        )

        order_counts[key] += 1

    predictions = []

    for restaurant in restaurants:

        for slot in upcoming_slots:

            matching_history = [
                previous
                for previous in historical_slots
                if previous.start_time == slot.start_time
                and previous.end_time == slot.end_time
                and previous.delivery_point
                == slot.delivery_point
            ]

            historical_count = sum(
                order_counts[
                    (restaurant.id, previous.id)
                ]
                for previous in matching_history
            )

            sample_size = len(matching_history)

            historical_average = (
                historical_count / sample_size
                if sample_size else 0
            )

            current_demand = order_counts[
                (restaurant.id, slot.id)
            ]

            if sample_size:

                predicted_demand = ceil(
                    max(
                        current_demand,
                        0.6 * historical_average
                        + 0.4 * current_demand
                    )
                )

            else:

                predicted_demand = current_demand

            total_slot_orders = sum(
                count
                for (restaurant_id, slot_id), count
                in order_counts.items()
                if slot_id == slot.id
            )

            remaining_capacity = max(
                0,
                slot.max_orders - total_slot_orders
            )

            predicted_demand = min(
                predicted_demand,
                current_demand + remaining_capacity
            )

            # Pooling potential is a heuristic score,
            # not a calibrated probability.

            pooling_score = min(
                100,
                round(
                    predicted_demand
                    / MINIMUM_MEMBERS * 100
                )
            )

            if predicted_demand >= 10:
                demand_level = "high"

            elif predicted_demand >= 3:
                demand_level = "moderate"

            else:
                demand_level = "low"

            full_circles, remainder = divmod(
                predicted_demand,
                MAXIMUM_MEMBERS
            )

            estimated_circles = full_circles + (
                1 if remainder >= MINIMUM_MEMBERS
                else 0
            )

            estimated_pooled_orders = (
                full_circles * MAXIMUM_MEMBERS
                + (
                    remainder
                    if remainder >= MINIMUM_MEMBERS
                    else 0
                )
            )

            estimated_delivery_savings = max(
                0,
                estimated_pooled_orders
                - estimated_circles
            ) * float(
                restaurant.base_delivery_fee
            )

            if sample_size >= 4:
                data_coverage = "good"

            elif sample_size >= 2:
                data_coverage = "limited"

            else:
                data_coverage = "insufficient"

            predictions.append({

                "restaurant_id": restaurant.id,

                "restaurant_name": restaurant.name,

                "delivery_slot_id": slot.id,

                "delivery_date": (
                    forecast_date.isoformat()
                ),

                "start_time": (
                    slot.start_time.isoformat()
                ),

                "end_time": (
                    slot.end_time.isoformat()
                ),

                "delivery_point": slot.delivery_point,

                "historical_average": round(
                    historical_average, 2
                ),

                "historical_samples": sample_size,

                "current_orders": current_demand,

                "predicted_orders": predicted_demand,

                "demand_level": demand_level,

                "pooling_potential_score": pooling_score,

                "estimated_circles": estimated_circles,

                "remaining_capacity": remaining_capacity,

                "estimated_delivery_savings": round(
                    estimated_delivery_savings, 2
                ),

                "data_coverage": data_coverage
            })

    predictions.sort(
        key=lambda item: (
            item["pooling_potential_score"],
            item["predicted_orders"]
        ),
        reverse=True
    )

    return {

        "module": "SyncPredict",

        "campus_id": campus_id,

        "forecast_date": forecast_date.isoformat(),

        "forecasting_method": (
            "Weighted historical demand heuristic"
        ),

        "historical_window_days": HISTORY_DAYS,

        "total_predictions": len(predictions),

        "best_pooling_opportunity": (
            predictions[0]
            if predictions
            and predictions[0]["predicted_orders"] >= 3
            else None
        ),

        "predictions": predictions
    }
