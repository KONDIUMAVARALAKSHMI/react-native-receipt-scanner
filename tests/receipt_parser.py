"""
Receipt parsing engine - Python implementation.
Parses raw OCR text into structured expense data.
"""

import re
from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any
from datetime import datetime


@dataclass
class LineItem:
    description: str
    price: float


@dataclass
class ConfidenceScores:
    merchant: str = "low"
    date: str = "low"
    total: str = "low"
    tax: str = "low"
    subtotal: str = "low"
    line_items: str = "low"


@dataclass
class ParsedReceipt:
    merchant: Optional[str] = None
    date: Optional[str] = None
    line_items: List[LineItem] = field(default_factory=list)
    subtotal: Optional[float] = None
    tax: Optional[float] = None
    total: Optional[float] = None
    confidence: ConfidenceScores = field(default_factory=ConfidenceScores)
    raw_text: str = ""


# ──────────────────────────────────────────────
# Regex patterns
# ──────────────────────────────────────────────

DATE_PATTERNS = [
    r"\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b",           # MM/DD/YYYY or MM-DD-YYYY
    r"\b(\d{4})[/-](\d{1,2})[/-](\d{1,2})\b",           # YYYY-MM-DD
    r"\b(\d{1,2})[/-](\d{1,2})[/-](\d{2})\b",           # MM/DD/YY
    r"\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b",
    r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})\b",
]

TOTAL_KEYWORDS = ["total", "balance due", "amount due", "grand total", "total due", "total amount"]
SUBTOTAL_KEYWORDS = ["subtotal", "sub total", "sub-total", "net total"]
TAX_KEYWORDS = ["tax", "sales tax", "hst", "gst", "vat", "state tax"]

PRICE_PATTERN = r"\$?\s*(\d{1,5}[.,]\d{2})\b"
LINE_ITEM_PATTERN = re.compile(r"^(.+?)\s+\$?\s*(\d{1,5}[.,]\d{2})\s*[A-Z]?\s*$")


def _clean_price(s: str) -> float:
    """Convert a string like '1,234.56' or '1234.56' to float."""
    return float(s.replace(",", ""))


def _extract_price(line: str) -> Optional[float]:
    """Extract the last price-like value from a line."""
    matches = re.findall(PRICE_PATTERN, line)
    if matches:
        return _clean_price(matches[-1])
    return None


def _parse_date(text: str) -> Optional[str]:
    """Try to find and normalise a date in the text."""
    month_map = {
        "jan": "01", "feb": "02", "mar": "03", "apr": "04",
        "may": "05", "jun": "06", "jul": "07", "aug": "08",
        "sep": "09", "oct": "10", "nov": "11", "dec": "12",
    }

    for pattern in DATE_PATTERNS:
        m = re.search(pattern, text, re.IGNORECASE)
        if m:
            groups = m.groups()
            try:
                # YYYY-MM-DD
                if len(groups[0]) == 4:
                    return f"{groups[0]}-{groups[1].zfill(2)}-{groups[2].zfill(2)}"
                # DD Mon YYYY
                if groups[1].lower()[:3] in month_map:
                    return f"{groups[2]}-{month_map[groups[1].lower()[:3]]}-{groups[0].zfill(2)}"
                # Mon DD YYYY
                if groups[0].lower()[:3] in month_map:
                    return f"{groups[2]}-{month_map[groups[0].lower()[:3]]}-{groups[1].zfill(2)}"
                # MM/DD/YYYY
                month, day, year = groups
                if len(year) == 2:
                    year = "20" + year
                return f"{year}-{month.zfill(2)}-{day.zfill(2)}"
            except Exception:
                continue
    return None


def parse_receipt(raw_text: str) -> ParsedReceipt:
    """
    Parse raw OCR text from a receipt into a structured ParsedReceipt object.
    """
    result = ParsedReceipt(raw_text=raw_text)
    lines = [line.strip() for line in raw_text.strip().splitlines()]
    non_empty = [l for l in lines if l]

    # ── 1. Merchant: first non-empty line ────────────────────────────────────
    if non_empty:
        result.merchant = non_empty[0]
        result.confidence.merchant = "high"

    # ── 2. Date ───────────────────────────────────────────────────────────────
    result.date = _parse_date(raw_text)
    result.confidence.date = "high" if result.date else "low"

    # ── 3. Totals & tax ───────────────────────────────────────────────────────
    total_candidates: List[float] = []
    subtotal_candidates: List[float] = []
    tax_candidates: List[float] = []

    for line in lines:
        line_lower = line.lower()
        price = _extract_price(line)
        if price is None:
            continue

        if any(kw in line_lower for kw in TOTAL_KEYWORDS) and "subtotal" not in line_lower:
            total_candidates.append(price)
        elif any(kw in line_lower for kw in SUBTOTAL_KEYWORDS):
            subtotal_candidates.append(price)
        elif any(kw in line_lower for kw in TAX_KEYWORDS):
            tax_candidates.append(price)

    # Pick the largest total candidate (grand total)
    if total_candidates:
        result.total = max(total_candidates)
        result.confidence.total = "high" if len(total_candidates) == 1 else "medium"

    if subtotal_candidates:
        result.subtotal = subtotal_candidates[0]
        result.confidence.subtotal = "high"

    if tax_candidates:
        result.tax = tax_candidates[0]
        result.confidence.tax = "high"

    # ── 4. Line items ─────────────────────────────────────────────────────────
    skip_keywords = set(TOTAL_KEYWORDS + SUBTOTAL_KEYWORDS + TAX_KEYWORDS +
                        ["change", "cash", "card", "visa", "mastercard", "amex",
                         "receipt", "thank", "welcome", "phone", "address", "www",
                         "store", "register", "cashier", "transaction", "auth"])

    for line in lines:
        line_lower = line.lower()
        if any(kw in line_lower for kw in skip_keywords):
            continue
        m = LINE_ITEM_PATTERN.match(line)
        if m:
            description = m.group(1).strip()
            price = _clean_price(m.group(2))
            # Skip if description looks like a header / address
            if len(description) < 2 or re.match(r"^\d+$", description):
                continue
            result.line_items.append(LineItem(description=description, price=price))

    if result.line_items:
        result.confidence.line_items = "high"

    # ── 5. Validation & confidence adjustment ─────────────────────────────────
    if result.subtotal and result.tax and result.total:
        computed = round(result.subtotal + result.tax, 2)
        if abs(computed - result.total) < 0.02:
            result.confidence.total = "high"
            result.confidence.tax = "high"
        else:
            result.confidence.total = "low"

    if result.line_items and result.subtotal:
        items_sum = round(sum(i.price for i in result.line_items), 2)
        if abs(items_sum - result.subtotal) > 0.10:
            result.confidence.line_items = "medium"

    # If no total found, confidence is low
    if result.total is None:
        result.confidence.total = "low"

    return result


def parsed_receipt_to_dict(r: ParsedReceipt) -> Dict[str, Any]:
    return {
        "merchant": r.merchant,
        "date": r.date,
        "line_items": [{"description": i.description, "price": i.price} for i in r.line_items],
        "subtotal": r.subtotal,
        "tax": r.tax,
        "total": r.total,
        "confidence": {
            "merchant": r.confidence.merchant,
            "date": r.confidence.date,
            "total": r.confidence.total,
            "tax": r.confidence.tax,
            "subtotal": r.confidence.subtotal,
            "line_items": r.confidence.line_items,
        },
    }
