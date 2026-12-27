from datetime import date
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from app.database import get_db
from app.models import User, Card, Transaction, TransactionType
from app.schemas import CardCreate, CardUpdate, CardOut
from app.auth import get_current_user

router = APIRouter(prefix="/cards", tags=["Cards"])

def _card_with_spend(card: Card, db: Session, year: int, month: int) -> dict:
    spent = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == card.user_id,
            Transaction.card_id == card.id,
            Transaction.type.in_([TransactionType.EXPENSE, TransactionType.WITHDRAWAL]),
        )
        .scalar()
    )
    spent_dec = Decimal(str(spent))
    budget_dec = Decimal(str(card.card_budget))
    return {
        "id": card.id,
        "user_id": card.user_id,
        "card_name": card.card_name,
        "bank_name": card.bank_name,
        "card_type": card.card_type,
        "last_four_digits": card.last_four_digits,
        "card_budget": budget_dec,
        "billing_date": card.billing_date,
        "color_theme": card.color_theme,
        "created_at": card.created_at,
        "spent_this_month": spent_dec,
        "remaining_budget": budget_dec - spent_dec,
    }

@router.get("/", response_model=list[CardOut])
def list_cards(
    year: int = Query(default=date.today().year),
    month: int = Query(default=date.today().month, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cards = db.query(Card).filter(Card.user_id == current_user.id).order_by(Card.created_at.desc()).all()
    return [_card_with_spend(c, db, year, month) for c in cards]

@router.get("/summary")
def cards_summary(
    year: int = Query(default=date.today().year),
    month: int = Query(default=date.today().month, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cards = db.query(Card).filter(Card.user_id == current_user.id).all()
    total_budget = sum((Decimal(str(c.card_budget)) for c in cards), Decimal("0.00"))
    total_spent = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.card_id.isnot(None),
            Transaction.type.in_([TransactionType.EXPENSE, TransactionType.WITHDRAWAL]),
        )
        .scalar()
    )
    total_spent_dec = Decimal(str(total_spent))
    return {
        "total_cards": len(cards),
        "total_budget": str(total_budget),
        "total_spent": str(total_spent_dec),
        "total_remaining": str(total_budget - total_spent_dec),
    }

@router.post("/", response_model=CardOut, status_code=status.HTTP_201_CREATED)
def create_card(
    payload: CardCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    card = Card(**payload.model_dump(), user_id=current_user.id)
    db.add(card)
    db.commit()
    db.refresh(card)
    today = date.today()
    return _card_with_spend(card, db, today.year, today.month)

@router.put("/{card_id}", response_model=CardOut)
def update_card(
    card_id: int,
    payload: CardUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    card = db.query(Card).filter(Card.id == card_id, Card.user_id == current_user.id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(card, key, val)
    db.commit()
    db.refresh(card)
    today = date.today()
    return _card_with_spend(card, db, today.year, today.month)

@router.delete("/{card_id}", status_code=204)
def delete_card(
    card_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    card = db.query(Card).filter(Card.id == card_id, Card.user_id == current_user.id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    db.delete(card)
    db.commit()
