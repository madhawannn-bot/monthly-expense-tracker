from datetime import date
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from app.database import get_db
from app.models import User, Transaction, Card, TransactionType, PaymentMethod
from app.schemas import TransactionCreate, TransactionUpdate, TransactionOut
from app.auth import get_current_user

router = APIRouter(prefix="/transactions", tags=["Transactions"])

@router.post("/", response_model=TransactionOut, status_code=201)
def create_transaction(
    payload: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.card_id is not None:
        card = db.query(Card).filter(Card.id == payload.card_id, Card.user_id == current_user.id).first()
        if not card:
            raise HTTPException(status_code=404, detail="Selected card not found")

    tx = Transaction(**payload.model_dump(), user_id=current_user.id)
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx

@router.get("/", response_model=list[TransactionOut])
def list_transactions(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2000),
    tx_type: Optional[TransactionType] = None,
    category: Optional[str] = None,
    payment_method: Optional[PaymentMethod] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    if year:
        q = q.filter(extract("year", Transaction.transaction_date) == year)
    if month:
        q = q.filter(extract("month", Transaction.transaction_date) == month)
    if tx_type:
        q = q.filter(Transaction.type == tx_type)
    if category:
        q = q.filter(Transaction.category == category)
    if payment_method:
        q = q.filter(Transaction.payment_method == payment_method)
    if search:
        q = q.filter(Transaction.description.ilike(f"%{search}%"))
    return q.order_by(Transaction.transaction_date.desc(), Transaction.transaction_time.desc()).all()

@router.get("/summary")
def get_summary(
    year: int = Query(default=date.today().year),
    month: int = Query(default=date.today().month, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from datetime import date as dt_date
    month_start = dt_date(year, month, 1)

    base_opening = Decimal(str(getattr(current_user, "opening_balance", 0) or 0))

    prior_income = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.type == TransactionType.INCOME,
            Transaction.transaction_date < month_start,
        )
        .scalar()
    )
    prior_expenses = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.type == TransactionType.EXPENSE,
            Transaction.transaction_date < month_start,
        )
        .scalar()
    )
    prior_withdrawals = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.type == TransactionType.WITHDRAWAL,
            Transaction.transaction_date < month_start,
        )
        .scalar()
    )
    carried_opening = base_opening + Decimal(str(prior_income)) - Decimal(str(prior_expenses)) - Decimal(str(prior_withdrawals))

    month_income = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.type == TransactionType.INCOME,
            extract("year", Transaction.transaction_date) == year,
            extract("month", Transaction.transaction_date) == month,
        )
        .scalar()
    )
    month_expenses = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.type == TransactionType.EXPENSE,
            extract("year", Transaction.transaction_date) == year,
            extract("month", Transaction.transaction_date) == month,
        )
        .scalar()
    )

    month_withdrawals = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.type == TransactionType.WITHDRAWAL,
            extract("year", Transaction.transaction_date) == year,
            extract("month", Transaction.transaction_date) == month,
        )
        .scalar()
    )

    inc_dec = Decimal(str(month_income))
    exp_dec = Decimal(str(month_expenses))
    wdr_dec = Decimal(str(month_withdrawals))
    available_balance = carried_opening + inc_dec - exp_dec - wdr_dec
    net_savings = inc_dec - exp_dec
    savings_pct = float(round((net_savings / inc_dec) * 100, 1)) if inc_dec > 0 else 0.0

    return {
        "base_opening_balance": str(base_opening),
        "opening_balance": str(carried_opening),
        "total_income": str(inc_dec),
        "total_expenses": str(exp_dec),
        "net_savings": str(net_savings),
        "available_balance": str(available_balance),
        "remaining_balance": str(available_balance),
        "savings_percentage": savings_pct,
    }
@router.put("/{tx_id}", response_model=TransactionOut)
def update_transaction(
    tx_id: int,
    payload: TransactionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tx = db.query(Transaction).filter(Transaction.id == tx_id, Transaction.user_id == current_user.id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(tx, key, val)
    db.commit()
    db.refresh(tx)
    return tx

@router.delete("/{tx_id}", status_code=204)
def delete_transaction(
    tx_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tx = db.query(Transaction).filter(Transaction.id == tx_id, Transaction.user_id == current_user.id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(tx)
    db.commit()
