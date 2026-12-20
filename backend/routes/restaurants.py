from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from models import Restaurant, MenuItem, CollectiveTier

router = APIRouter(
    prefix="/api/restaurants",
    tags=["Restaurants"]
)


@router.get("")
def list_restaurants(
    campus_id: int,
    db: Session = Depends(get_db)
):
    restaurants = db.scalars(
        select(Restaurant)
        .where(
            Restaurant.campus_id == campus_id,
            Restaurant.is_active.is_(True)
        )
        .order_by(Restaurant.name)
    ).all()

    return {
        "campus_id": campus_id,
        "restaurants": [
            {
                "restaurant_id": restaurant.id,
                "name": restaurant.name,
                "cuisine": restaurant.cuisine,
                "rating": float(restaurant.rating or 0),
                "distance_km": float(
                    restaurant.distance_km or 0
                ),
                "base_delivery_fee": float(
                    restaurant.base_delivery_fee
                ),
                "minimum_order": float(
                    restaurant.minimum_order
                ),
                "accepts_collective":
                    restaurant.accepts_collective,
                "accepts_syncpass":
                    restaurant.accepts_syncpass
            }
            for restaurant in restaurants
        ]
    }


@router.get("/{restaurant_id}/menu")
def get_restaurant_menu(
    restaurant_id: int,
    db: Session = Depends(get_db)
):
    restaurant = db.get(Restaurant, restaurant_id)

    if not restaurant or not restaurant.is_active:
        raise HTTPException(
            status_code=404,
            detail="Restaurant unavailable"
        )

    items = db.scalars(
        select(MenuItem)
        .where(
            MenuItem.restaurant_id == restaurant_id,
            MenuItem.is_available.is_(True)
        )
        .order_by(MenuItem.category, MenuItem.name)
    ).all()

    tiers = db.scalars(
        select(CollectiveTier)
        .where(
            CollectiveTier.restaurant_id == restaurant_id,
            CollectiveTier.is_active.is_(True)
        )
        .order_by(CollectiveTier.minimum_quantity)
    ).all()

    return {
        "restaurant_id": restaurant_id,
        "restaurant_name": restaurant.name,
        "menu": [
            {
                "menu_item_id": item.id,
                "name": item.name,
                "description": item.description,
                "category": item.category,
                "price": float(item.price),
                "is_vegetarian": item.is_vegetarian,
                "image_url": item.image_url,
                "collective_tiers": [
                    {
                        "minimum_quantity":
                            tier.minimum_quantity,
                        "discount_percentage": float(
                            tier.discount_percentage
                        )
                    }
                    for tier in tiers
                    if tier.menu_item_id == item.id
                    and restaurant.accepts_collective
                ]
            }
            for item in items
        ]
    }