
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy import select
from sqlalchemy.orm import Session

from models import CollectiveTier


def money(value):

    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


def get_discount_percentage(
    db: Session,
    restaurant_id: int,
    menu_item_id: int,
    total_quantity: int
):

    tier = db.scalars(
        select(CollectiveTier)
        .where(
            CollectiveTier.restaurant_id == restaurant_id,
            CollectiveTier.menu_item_id == menu_item_id,
            CollectiveTier.minimum_quantity <= total_quantity,
            CollectiveTier.is_active.is_(True)
        )
        .order_by(
            CollectiveTier.minimum_quantity.desc()
        )
    ).first()

    if not tier:
        return Decimal("0")

    return Decimal(str(tier.discount_percentage))


def calculate_item_discount(
    db: Session,
    restaurant_id: int,
    menu_item_id: int,
    unit_price,
    individual_quantity: int,
    collective_quantity: int
):

    percentage = get_discount_percentage(
        db=db,
        restaurant_id=restaurant_id,
        menu_item_id=menu_item_id,
        total_quantity=collective_quantity
    )

    subtotal = (
        Decimal(str(unit_price))
        * individual_quantity
    )

    discount = money(
        subtotal * percentage / Decimal("100")
    )

    return {
        "menu_item_id": menu_item_id,
        "individual_quantity": individual_quantity,
        "collective_quantity": collective_quantity,
        "discount_percentage": percentage,
        "subtotal": money(subtotal),
        "discount": discount,
        "discounted_total": money(subtotal - discount)
    }
