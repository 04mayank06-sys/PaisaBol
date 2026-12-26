from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.deps import get_current_user
from app import models, schemas

router = APIRouter()


@router.post("", response_model=schemas.TransactionResponse, status_code=status.HTTP_201_CREATED)
def create_transaction(
    tx_in: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # Duplicate prevention: Check if identical transaction was logged in the last 30 seconds
    thirty_sec_ago = datetime.utcnow() - timedelta(seconds=30)
    duplicate = db.query(models.Transaction).filter(
        models.Transaction.user_id == current_user.id,
        models.Transaction.amount == tx_in.amount,
        models.Transaction.category == tx_in.category,
        models.Transaction.date == tx_in.date,
        models.Transaction.description == tx_in.description,
        models.Transaction.created_at >= thirty_sec_ago
    ).first()

    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate transaction detected within the last 30 seconds."
        )

    tx = models.Transaction(
        user_id=current_user.id,
        **tx_in.model_dump()
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx


@router.get("", response_model=List[schemas.TransactionResponse])
def get_transactions(
    month: Optional[str] = Query(None, description="Filter by YYYY-MM, e.g. 2026-01"),
    category: Optional[str] = Query(None, description="Filter by category"),
    transaction_type: Optional[str] = Query(None, description="expense or income"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    query = db.query(models.Transaction).filter(models.Transaction.user_id == current_user.id)

    if month:
        # Filter dates starting with "YYYY-MM"
        query = query.filter(models.Transaction.date.cast(models.String).like(f"{month}%"))
    if category:
        query = query.filter(models.Transaction.category.ilike(category))
    if transaction_type:
        query = query.filter(models.Transaction.transaction_type == transaction_type)

    return query.order_by(models.Transaction.date.desc(), models.Transaction.id.desc()).all()


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    tx = db.query(models.Transaction).filter(
        models.Transaction.id == transaction_id,
        models.Transaction.user_id == current_user.id
    ).first()

    if not tx:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    db.delete(tx)
    db.commit()
    return None