from datetime import date, time, datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from app.models import TransactionType, PaymentMethod

class UserCreate(BaseModel):
    full_name: str
    username: str
    email: EmailStr
    password: str = Field(min_length=6)

class UserLogin(BaseModel):
    identifier: str  # email or username
    password: str

class UserOut(BaseModel):
    id: int
    full_name: str
    username: str
    email: EmailStr
    currency: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class TransactionBase(BaseModel):
    type: TransactionType
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    category: str
    description: Optional[str] = None
    payment_method: PaymentMethod
    card_id: Optional[int] = None
    transaction_date: date
    transaction_time: time

class TransactionCreate(TransactionBase):
    pass

class TransactionUpdate(BaseModel):
    type: Optional[TransactionType] = None
    amount: Optional[Decimal] = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    category: Optional[str] = None
    description: Optional[str] = None
    payment_method: Optional[PaymentMethod] = None
    card_id: Optional[int] = None
    transaction_date: Optional[date] = None
    transaction_time: Optional[time] = None

class TransactionOut(TransactionBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

from app.models import CardType

class CardBase(BaseModel):
    card_name: str = Field(min_length=1, max_length=100)
    bank_name: str = Field(min_length=1, max_length=100)
    card_type: CardType
    last_four_digits: str = Field(min_length=4, max_length=4, pattern=r"^\d{4}$")
    card_budget: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    billing_date: Optional[int] = Field(default=None, ge=1, le=31)
    color_theme: str = "forest"

class CardCreate(CardBase):
    pass

class CardUpdate(BaseModel):
    card_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    bank_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    card_type: Optional[CardType] = None
    last_four_digits: Optional[str] = Field(default=None, min_length=4, max_length=4, pattern=r"^\d{4}$")
    card_budget: Optional[Decimal] = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    billing_date: Optional[int] = Field(default=None, ge=1, le=31)
    color_theme: Optional[str] = None

class CardOut(CardBase):
    id: int
    user_id: int
    spent_this_month: Decimal = Decimal("0.00")
    remaining_budget: Decimal = Decimal("0.00")
    created_at: datetime

    class Config:
        from_attributes = True
