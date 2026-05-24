from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    merchant = Column(String, nullable=False)
    purchase_date = Column(Date, nullable=False)
    total = Column(Float, nullable=False)
    tax = Column(Float, nullable=True)
    category = Column(String, nullable=False, default="Uncategorized")
    line_items = relationship("LineItem", back_populates="expense", cascade="all, delete-orphan")


class LineItem(Base):
    __tablename__ = "line_items"

    id = Column(Integer, primary_key=True, index=True)
    description = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    expense_id = Column(Integer, ForeignKey("expenses.id"), nullable=False)
    expense = relationship("Expense", back_populates="line_items")
