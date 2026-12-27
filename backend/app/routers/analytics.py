from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import datetime

from app.database import get_db
from app.deps import get_current_user
from app import models, schemas

router = APIRouter()


@router.get("/summary", response_model=schemas.MonthlySummaryResponse)
def get_monthly_summary(
    month: Optional[str] = Query(None, description="Format YYYY-MM, e.g. 2026-01"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    target_month = month or datetime.now().strftime("%Y-%m")

    # 1. Total Expenses
    total_expense = db.query(func.sum(models.Transaction.amount)).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.transaction_type == "expense",
        models.Transaction.date.cast(models.String).like(f"{target_month}%")
    ).scalar() or 0.0

    # 2. Total Income
    total_income = db.query(func.sum(models.Transaction.amount)).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.transaction_type == "income",
        models.Transaction.date.cast(models.String).like(f"{target_month}%")
    ).scalar() or 0.0

    # 3. Transaction Count
    tx_count = db.query(models.Transaction).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.date.cast(models.String).like(f"{target_month}%")
    ).count()

    # 4. Total Budget Set
    total_budget = db.query(func.sum(models.Budget.monthly_limit)).filter(
        models.Budget.user_id == current_user.id,
        models.Budget.month == target_month
    ).scalar() or 0.0

    # 5. Top Spending Category
    top_cat = db.query(
        models.Transaction.category,
        func.sum(models.Transaction.amount).label("cat_total")
    ).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.transaction_type == "expense",
        models.Transaction.date.cast(models.String).like(f"{target_month}%")
    ).group_by(models.Transaction.category).order_by(func.sum(models.Transaction.amount).desc()).first()

    top_category_name = top_cat[0] if top_cat else None

    # Python math
    net_savings = round(total_income - total_expense, 2)
    budget_spent_pct = round((total_expense / total_budget * 100), 1) if total_budget > 0 else 0.0

    return {
        "month": target_month,
        "total_income": round(float(total_income), 2),
        "total_expense": round(float(total_expense), 2),
        "net_savings": net_savings,
        "total_budget": round(float(total_budget), 2),
        "budget_spent_percentage": budget_spent_pct,
        "top_spending_category": top_category_name,
        "transaction_count": tx_count,
    }


@router.get("/categories", response_model=schemas.CategoryBreakdownResponse)
def get_category_breakdown(
    month: Optional[str] = Query(None, description="Format YYYY-MM, e.g. 2026-01"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    target_month = month or datetime.now().strftime("%Y-%m")

    # Get sum per category for expenses
    cat_expenses = db.query(
        models.Transaction.category,
        func.sum(models.Transaction.amount).label("cat_total")
    ).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.transaction_type == "expense",
        models.Transaction.date.cast(models.String).like(f"{target_month}%")
    ).group_by(models.Transaction.category).all()

    # Get budgets for the month
    budgets = db.query(models.Budget).filter(
        models.Budget.user_id == current_user.id,
        models.Budget.month == target_month
    ).all()
    budget_map = {b.category.lower(): b.monthly_limit for b in budgets}

    total_expense = sum(c[1] for c in cat_expenses) or 0.0

    categories_list = []
    for cat_name, cat_total in cat_expenses:
        spent = float(cat_total)
        pct = round((spent / total_expense) * 100, 1) if total_expense > 0 else 0.0
        limit = budget_map.get(cat_name.lower())
        is_over = (spent > limit) if limit else False

        categories_list.append({
            "category": cat_name,
            "total_spent": round(spent, 2),
            "percentage_of_total": pct,
            "budget_limit": limit,
            "is_over_budget": is_over,
        })

    return {
        "month": target_month,
        "total_expense": round(total_expense, 2),
        "categories": categories_list,
    }