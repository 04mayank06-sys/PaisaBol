from datetime import date, datetime
from typing import Optional, List, Dict, Any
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

# ---------------- AUTHENTICATION SCHEMAS ----------------

class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    preferred_language: str = "hi-IN"


class UserLogin(BaseModel):
    email: str
    password: str

class ProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    preferred_language: str = Field(default="hi-IN", max_length=10)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse        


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
    spent: float = 0.0
    remaining: float = 0.0
    percentage_used: float = 0.0

    class Config:
        from_attributes = True


# ---------------- ANALYTICS SCHEMAS ----------------
class MonthlySummaryResponse(BaseModel):
    month: str
    total_income: float
    total_expense: float
    net_savings: float
    total_budget: float
    budget_spent_percentage: float
    top_spending_category: Optional[str] = None
    transaction_count: int


class CategoryBreakdownItem(BaseModel):
    category: str
    total_spent: float
    percentage_of_total: float
    budget_limit: Optional[float] = None
    is_over_budget: bool = False


class CategoryBreakdownResponse(BaseModel):
    month: str
    total_expense: float
    categories: List[CategoryBreakdownItem]


# ---------------- AI SCHEMAS ----------------
class ExtractExpenseRequest(BaseModel):
    text: str = Field(..., min_length=2, description="Expense sentence in Hindi/Hinglish/English")


class ExtractedExpenseData(BaseModel):
    amount: Optional[float] = None
    currency: str = "INR"
    category: str = "miscellaneous"
    description: str = ""
    date: date
    transaction_type: str = "expense"
    confidence_score: float = 0.95


class VoiceExpenseResponse(BaseModel):
    transcript: str
    extracted_data: ExtractedExpenseData


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    month: Optional[str] = None


class AIChatResponse(BaseModel):
    user_message: str
    ai_response: str
    context_used: Dict[str, Any]
    intent: str = "general_conversation"

class AISpeakRequest(BaseModel):
    text: str = Field(..., min_length=1)
    language: str = Field(default="hi-IN")