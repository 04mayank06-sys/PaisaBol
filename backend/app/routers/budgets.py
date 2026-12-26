from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.deps import get_current_user
from app import models, schemas

router = APIRouter()


@router.post("", response_model=schemas.BudgetResponse)
def set_or_update_budget(
    budget_in: schemas.BudgetCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # Upsert: check if budget already exists for category & month
    budget = db.query(models.Budget).filter(
        models.Budget.user_id == current_user.id,
        models.Budget.category.ilike(budget_in.category),
        models.Budget.month == budget_in.month
    ).first()

    if budget:
        budget.monthly_limit = budget_in.monthly_limit
    else:
        budget = models.Budget(
            user_id=current_user.id,
            category=budget_in.category.lower().strip(),
            monthly_limit=budget_in.monthly_limit,
            month=budget_in.month
        )
        db.add(budget)

    db.commit()
    db.refresh(budget)

    # Compute spent
    spent = calculate_spent(db, current_user.id, budget.category, budget.month)
    return build_budget_response(budget, spent)


@router.get("", response_model=List[schemas.BudgetResponse])
def get_budgets(
    month: Optional[str] = Query(None, description="Format YYYY-MM. Defaults to current month"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    target_month = month or datetime.now().strftime("%Y-%m")

    budgets = db.query(models.Budget).filter(
        models.Budget.user_id == current_user.id,
        models.Budget.month == target_month
    ).all()

    result = []
    for b in budgets:
        spent = calculate_spent(db, current_user.id, b.category, b.month)
        result.append(build_budget_response(b, spent))

    return result


def calculate_spent(db: Session, user_id: int, category: str, month: str) -> float:
    """Calculates actual expenses in Python using DB SUM."""
    total = db.query(func.sum(models.Transaction.amount)).filter(
        models.Transaction.user_id == user_id,
        models.Transaction.category.ilike(category),
        models.Transaction.transaction_type == "expense",
        models.Transaction.date.cast(models.String).like(f"{month}%")
    ).scalar()
    return round(float(total or 0.0), 2)


def build_budget_response(budget: models.Budget, spent: float) -> dict:
    remaining = round(budget.monthly_limit - spent, 2)
    percentage = round((spent / budget.monthly_limit) * 100, 1) if budget.monthly_limit > 0 else 0.0
    return {
        "id": budget.id,
        "user_id": budget.user_id,
        "category": budget.category,
        "monthly_limit": budget.monthly_limit,
        "month": budget.month,
        "spent": spent,
        "remaining": remaining,
        "percentage_used": percentage,
    }