from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Numeric, Date, Time,
    DateTime, ForeignKey, Enum, Text
)
from sqlalchemy.orm import relationship
from app.database import Base
import enum

class TransactionType(str, enum.Enum):
    INCOME = "income"
    EXPENSE = "expense"
    WITHDRAWAL = "withdrawal"

class PaymentMethod(str, enum.Enum):
    DEBIT_CARD = "debit_card"
    CREDIT_CARD = "credit_card"
    CASH = "cash"
    UPI = "upi"
    OTHER = "other"

class CardType(str, enum.Enum):
    DEBIT = "debit"
    CREDIT = "credit"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    username = Column(String(60), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    currency = Column(String(10), default="INR", nullable=False)
    opening_balance = Column(Numeric(12, 2), nullable=False, default=0.00)
    created_at = Column(DateTime, default=datetime.utcnow)

    transactions = relationship("Transaction", back_populates="user", cascade="all, delete-orphan")
    cards = relationship("Card", back_populates="user", cascade="all, delete-orphan")

class Card(Base):
    __tablename__ = "cards"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    card_name = Column(String(100), nullable=False)
    bank_name = Column(String(100), nullable=False)
    card_type = Column(Enum(CardType), nullable=False)
    last_four_digits = Column(String(4), nullable=False)
    card_budget = Column(Numeric(12, 2), nullable=False, default=0.00)
    billing_date = Column(Integer, nullable=True)
    color_theme = Column(String(30), default="forest")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="cards")
    transactions = relationship("Transaction", back_populates="card")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    card_id = Column(Integer, ForeignKey("cards.id", ondelete="SET NULL"), nullable=True, index=True)
    type = Column(Enum(TransactionType), nullable=False, index=True)
    amount = Column(Numeric(12, 2), nullable=False)
    category = Column(String(60), nullable=False, index=True)
    description = Column(Text, nullable=True)
    payment_method = Column(Enum(PaymentMethod), nullable=False, default=PaymentMethod.UPI)
    transaction_date = Column(Date, nullable=False, index=True)
    transaction_time = Column(Time, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="transactions")
    card = relationship("Card", back_populates="transactions")
