"""
Test suite for the receipt parsing engine.
Tests cover 5+ fixtures across 3+ distinct receipt formats.

Run with:  pytest tests/ -v
"""

import pytest
import sys
import os

# Allow importing from tests/ directory
sys.path.insert(0, os.path.dirname(__file__))

from receipt_parser import parse_receipt, ParsedReceipt, LineItem
from fixtures import (
    FIXTURE_FAST_FOOD,
    FIXTURE_SUPERMARKET,
    FIXTURE_RESTAURANT,
    FIXTURE_GAS_STATION,
    FIXTURE_COFFEE,
    FIXTURE_PHARMACY,
    FIXTURE_NOISY,
)


# ══════════════════════════════════════════════════════════════════════════════
# Fixture 1 – Fast-food receipt (McDonald's)
# ══════════════════════════════════════════════════════════════════════════════

class TestFastFoodReceipt:
    def setup_method(self):
        self.result = parse_receipt(FIXTURE_FAST_FOOD)

    def test_merchant_extracted(self):
        assert self.result.merchant is not None
        assert "MCDONALD" in self.result.merchant.upper()

    def test_date_extracted(self):
        assert self.result.date == "2024-03-15"

    def test_total_extracted(self):
        assert self.result.total is not None
        assert abs(self.result.total - 11.55) < 0.01

    def test_tax_extracted(self):
        assert self.result.tax is not None
        assert abs(self.result.tax - 0.88) < 0.01

    def test_subtotal_extracted(self):
        assert self.result.subtotal is not None
        assert abs(self.result.subtotal - 10.67) < 0.01

    def test_line_items_present(self):
        assert len(self.result.line_items) >= 3

    def test_line_item_prices(self):
        prices = [item.price for item in self.result.line_items]
        assert 1.99 in prices or any(abs(p - 1.99) < 0.01 for p in prices)

    def test_confidence_merchant_high(self):
        assert self.result.confidence.merchant == "high"

    def test_confidence_total_high(self):
        assert self.result.confidence.total in ("high", "medium")


# ══════════════════════════════════════════════════════════════════════════════
# Fixture 2 – Supermarket receipt (Walmart)
# ══════════════════════════════════════════════════════════════════════════════

class TestSupermarketReceipt:
    def setup_method(self):
        self.result = parse_receipt(FIXTURE_SUPERMARKET)

    def test_merchant_extracted(self):
        assert self.result.merchant is not None
        assert "WALMART" in self.result.merchant.upper()

    def test_date_extracted(self):
        assert self.result.date == "2024-01-22"

    def test_total_extracted(self):
        assert self.result.total is not None
        assert abs(self.result.total - 51.00) < 0.01

    def test_subtotal_extracted(self):
        assert self.result.subtotal is not None
        assert abs(self.result.subtotal - 47.11) < 0.01

    def test_tax_extracted(self):
        assert self.result.tax is not None
        assert abs(self.result.tax - 3.89) < 0.01

    def test_line_items_present(self):
        assert len(self.result.line_items) >= 5

    def test_subtotal_tax_add_to_total(self):
        if self.result.subtotal and self.result.tax and self.result.total:
            computed = round(self.result.subtotal + self.result.tax, 2)
            assert abs(computed - self.result.total) < 0.05


# ══════════════════════════════════════════════════════════════════════════════
# Fixture 3 – Restaurant receipt with tip (Olive Garden)
# ══════════════════════════════════════════════════════════════════════════════

class TestRestaurantReceipt:
    def setup_method(self):
        self.result = parse_receipt(FIXTURE_RESTAURANT)

    def test_merchant_extracted(self):
        assert self.result.merchant is not None
        assert len(self.result.merchant) > 0

    def test_date_extracted(self):
        assert self.result.date == "2023-12-20"

    def test_total_extracted(self):
        # Total before tip is 59.26; total with tip is 69.93 (highest value)
        assert self.result.total is not None
        assert self.result.total >= 59.00

    def test_subtotal_extracted(self):
        assert self.result.subtotal is not None
        assert abs(self.result.subtotal - 52.44) < 0.01

    def test_line_items_present(self):
        assert len(self.result.line_items) >= 3

    def test_confidence_date_high(self):
        assert self.result.confidence.date == "high"


# ══════════════════════════════════════════════════════════════════════════════
# Fixture 4 – Gas station receipt (Shell)
# ══════════════════════════════════════════════════════════════════════════════

class TestGasStationReceipt:
    def setup_method(self):
        self.result = parse_receipt(FIXTURE_GAS_STATION)

    def test_merchant_extracted(self):
        assert self.result.merchant is not None
        assert "SHELL" in self.result.merchant.upper()

    def test_date_extracted(self):
        assert self.result.date is not None
        assert "2023-12-05" == self.result.date

    def test_total_extracted(self):
        assert self.result.total is not None
        assert abs(self.result.total - 42.68) < 0.01

    def test_tax_is_zero_or_none(self):
        # Gas station may have $0 tax line
        if self.result.tax is not None:
            assert self.result.tax >= 0.0


# ══════════════════════════════════════════════════════════════════════════════
# Fixture 5 – Coffee shop receipt (Starbucks)
# ══════════════════════════════════════════════════════════════════════════════

class TestCoffeeShopReceipt:
    def setup_method(self):
        self.result = parse_receipt(FIXTURE_COFFEE)

    def test_merchant_extracted(self):
        assert self.result.merchant is not None
        assert "STARBUCKS" in self.result.merchant.upper()

    def test_date_extracted(self):
        assert self.result.date == "2023-11-30"

    def test_total_extracted(self):
        assert self.result.total is not None
        assert abs(self.result.total - 12.61) < 0.01

    def test_line_items_count(self):
        assert len(self.result.line_items) >= 2

    def test_line_item_prices_match(self):
        prices = [item.price for item in self.result.line_items]
        assert any(abs(p - 5.45) < 0.01 for p in prices)


# ══════════════════════════════════════════════════════════════════════════════
# Fixture 6 – Pharmacy receipt (CVS)
# ══════════════════════════════════════════════════════════════════════════════

class TestPharmacyReceipt:
    def setup_method(self):
        self.result = parse_receipt(FIXTURE_PHARMACY)

    def test_merchant_extracted(self):
        assert self.result.merchant is not None
        assert "CVS" in self.result.merchant.upper()

    def test_date_extracted(self):
        assert self.result.date == "2024-02-14"

    def test_total_extracted(self):
        assert self.result.total is not None
        assert abs(self.result.total - 34.19) < 0.01

    def test_subtotal_extracted(self):
        assert self.result.subtotal is not None
        assert abs(self.result.subtotal - 31.95) < 0.01

    def test_line_items_present(self):
        assert len(self.result.line_items) >= 4


# ══════════════════════════════════════════════════════════════════════════════
# Fixture 7 – Noisy / ambiguous OCR (low confidence)
# ══════════════════════════════════════════════════════════════════════════════

class TestNoisyReceipt:
    def setup_method(self):
        self.result = parse_receipt(FIXTURE_NOISY)

    def test_parser_does_not_crash(self):
        assert self.result is not None

    def test_merchant_present(self):
        # Even noisy receipts should have something in the merchant field
        assert self.result.merchant is not None

    def test_result_has_raw_text(self):
        assert len(self.result.raw_text) > 0


# ══════════════════════════════════════════════════════════════════════════════
# Edge-case / unit tests
# ══════════════════════════════════════════════════════════════════════════════

class TestParserEdgeCases:
    def test_empty_string(self):
        result = parse_receipt("")
        assert result.merchant is None
        assert result.total is None
        assert result.line_items == []

    def test_no_date(self):
        result = parse_receipt("SOME STORE\nITEM ONE 5.00\nTOTAL 5.00")
        assert result.date is None
        assert result.confidence.date == "low"

    def test_single_line_total(self):
        result = parse_receipt("MY STORE\nTOTAL $9.99")
        assert result.total is not None
        assert abs(result.total - 9.99) < 0.01

    def test_confidence_low_when_no_total(self):
        result = parse_receipt("STORE NAME\nSOME ITEM\n2024-01-01")
        assert result.confidence.total == "low"

    def test_multiple_date_formats(self):
        from receipt_parser import _parse_date
        assert _parse_date("Date: 12/25/2023") == "2023-12-25"
        assert _parse_date("2024-01-15") == "2024-01-15"
        assert _parse_date("25 Dec 2023") == "2023-12-25"
        assert _parse_date("Jan 5, 2024") == "2024-01-05"
