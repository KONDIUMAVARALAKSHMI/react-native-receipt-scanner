from pydantic import BaseModel
from datetime import date
from typing import List, Optional


class LineItemBase(BaseModel):
    description: str
    price: float


class LineItemCreate(LineItemBase):
    pass


class LineItem(LineItemBase):
    id: int
    expense_id: int

    class Config:
        from_attributes = True


class ExpenseCreate(BaseModel):
    merchant: str
    purchase_date: date
    line_items: List[LineItemCreate] = []
    total: float
    tax: Optional[float] = None


class Expense(ExpenseCreate):
    id: int
    category: str
    line_items: List[LineItem] = []

    class Config:
        from_attributes = True
