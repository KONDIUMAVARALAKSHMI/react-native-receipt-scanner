from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse, RedirectResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import csv
import io
from datetime import datetime
from . import models, schemas, database, category_inference

app = FastAPI(title="Receipt Scanner API", version="1.0.0")

# Create tables on startup
models.Base.metadata.create_all(bind=database.engine)


def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
def root():
    return RedirectResponse(url="/docs")


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/expenses", response_model=schemas.Expense, status_code=201)
def create_expense(expense: schemas.ExpenseCreate, db: Session = Depends(get_db)):
    category = category_inference.infer_category(expense.merchant)

    db_expense = models.Expense(
        merchant=expense.merchant,
        purchase_date=expense.purchase_date,
        total=expense.total,
        tax=expense.tax,
        category=category,
    )
    db.add(db_expense)
    db.flush()

    for item in expense.line_items:
        db_item = models.LineItem(
            description=item.description,
            price=item.price,
            expense_id=db_expense.id,
        )
        db.add(db_item)

    db.commit()
    db.refresh(db_expense)
    return db_expense


@app.get("/expenses", response_model=List[schemas.Expense])
def get_expenses(db: Session = Depends(get_db)):
    return db.query(models.Expense).all()


@app.get("/expenses/summary")
def get_summary(month: str = Query(..., description="Format: YYYY-MM"), db: Session = Depends(get_db)):
    try:
        year, mon = map(int, month.split("-"))
    except ValueError:
        raise HTTPException(status_code=400, detail="month must be in YYYY-MM format")

    expenses = db.query(models.Expense).all()
    filtered = [
        e for e in expenses
        if e.purchase_date.year == year and e.purchase_date.month == mon
    ]

    total_expenses = sum(e.total for e in filtered)
    category_summary = {}
    for e in filtered:
        category_summary[e.category] = category_summary.get(e.category, 0.0) + e.total

    return {
        "month": month,
        "total_expenses": round(total_expenses, 2),
        "category_summary": {k: round(v, 2) for k, v in category_summary.items()},
    }


@app.get("/expenses/export")
def export_csv(month: str = Query(..., description="Format: YYYY-MM"), db: Session = Depends(get_db)):
    try:
        year, mon = map(int, month.split("-"))
    except ValueError:
        raise HTTPException(status_code=400, detail="month must be in YYYY-MM format")

    expenses = db.query(models.Expense).all()
    filtered = [
        e for e in expenses
        if e.purchase_date.year == year and e.purchase_date.month == mon
    ]

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "date", "merchant", "category", "total", "tax"])
    for e in filtered:
        writer.writerow([e.id, e.purchase_date.isoformat(), e.merchant, e.category, e.total, e.tax or ""])

    output.seek(0)
    filename = f"expenses_{month}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
