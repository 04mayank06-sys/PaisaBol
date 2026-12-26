from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, Field, field_validator
import re


# ---------------- USER SCHEMAS ----------------
class UserBase(BaseModel):
    name: str
    email: str
    preferred_language: str = "hi-IN"


class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------- TRANSACTION SCHEMAS ----------------
class TransactionCreate(BaseModel):
    amount: float = Field(gt=0, description="Amount must be greater than zero")
    currency: str = Field(default="INR", max_length=3)
    category: str = Field(min_length=1, max_length=50)
    description: Optional[str] = None
    date: date
    transaction_type: str = Field(default="expense", pattern="^(expense|income)$")


class TransactionResponse(BaseModel):
    id: int
    user_id: int
    amount: float
    currency: str
    category: str
    description: Optional[str]
    date: date
    transaction_type: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------- BUDGET SCHEMAS ----------------
class BudgetCreate(BaseModel):
    category: str = Field(min_length=1, max_length=50)
    monthly_limit: float = Field(gt=0, description="Monthly limit must be greater than 0")
    month: str = Field(description="Format YYYY-MM, e.g. 2026-01")

    @field_validator("month")
    def validate_month_format(cls, v: str):
        if not re.match(r"^\d{4}-(0[1-9]|1[0-2])$", v):
            raise ValueError("Month must be in YYYY-MM format (e.g. 2026-01)")
        return v


class BudgetResponse(BaseModel):
    id: int
    user_id: int
    category: str
    monthly_limit: float
    month: str
    spent: float = 0.0          # Calculated dynamically
    remaining: float = 0.0      # Calculated dynamically
    percentage_used: float = 0.0  # Calculated dynamically

    class Config:
        from_attributes = True