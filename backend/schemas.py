
from pydantic import BaseModel, Field
from datetime import time, date
from pydantic import model_validator


class PooledOrderItem(BaseModel):
    menu_item_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=20)


class PooledOrderRequest(BaseModel):
    student_id: int = Field(gt=0)
    restaurant_id: int = Field(gt=0)
    delivery_slot_id: int = Field(gt=0)

    items: list[PooledOrderItem] = Field(
        min_length=1,
        max_length=20
    )
class SubscriptionPurchaseRequest(BaseModel):
    student_id: int = Field(gt=0)
    plan_id: int = Field(gt=0)



class TimetableEntry(BaseModel):

    day_of_week: int = Field(ge=0, le=6)

    subject: str = Field(
        min_length=1,
        max_length=150
    )

    start_time: time
    end_time: time

    slot_type: str = "class"

    @model_validator(mode="after")
    def validate_timing(self):

        if self.end_time <= self.start_time:
            raise ValueError(
                "End time must be after start time"
            )

        return self


class TimetableUploadRequest(BaseModel):

    student_id: int = Field(gt=0)

    entries: list[TimetableEntry] = Field(
        min_length=1,
        max_length=100
    )


class ExamEntry(BaseModel):

    exam_date: date

    start_time: time
    end_time: time

    @model_validator(mode="after")
    def validate_timing(self):

        if self.end_time <= self.start_time:
            raise ValueError(
                "End time must be after start time"
            )

        return self   

class CreditRedemptionRequest(BaseModel):
    student_id: int = Field(gt=0)
    order_id: int = Field(gt=0)


class CircleFinalizationRequest(BaseModel):
    circle_id: int = Field(gt=0)

from decimal import Decimal


class BudgetRequest(BaseModel):

    student_id: int = Field(gt=0)

    monthly_limit: Decimal = Field(
        gt=0,
        le=100000,
        decimal_places=2
    )