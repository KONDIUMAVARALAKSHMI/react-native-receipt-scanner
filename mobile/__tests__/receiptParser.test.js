/**
 * Jest tests for the JavaScript receipt parser.
 * Run with: cd mobile && npm test
 */

import { parseReceipt } from "../src/utils/receiptParser";

// ── Fixtures ──────────────────────────────────────────────────────────────────

const FIXTURE_FAST_FOOD = `MCDONALD'S
123 MAIN STREET
ANYTOWN, USA 12345

Date: 03/15/2024
Order #: 4821

CHEESEBURGER          1.99
HAPPY MEAL            4.50
LARGE FRIES           2.29
MEDIUM COKE           1.89

SUBTOTAL              10.67
TAX                    0.88
TOTAL                 11.55

CASH                  15.00
CHANGE                 3.45

Thank you!`;

const FIXTURE_SUPERMARKET = `WALMART SUPERCENTER
456 SHOPPING BLVD

DATE: 01/22/2024

BREAD WHOLE GRAIN          3.48
MILK 1 GALLON              3.98
EGGS 12 COUNT              2.97
BUTTER SALTED              4.27
ORANGE JUICE               3.78

SUBTOTAL                  18.48
SALES TAX (8.25%)          1.52
TOTAL                     20.00

VISA ENDING 1234          20.00`;

const FIXTURE_RESTAURANT = `THE OLIVE GARDEN
789 RESTAURANT ROW

DATE: 12/20/2023

CHICKEN ALFREDO        16.99
FETTUCCINE PRIMAVERA   14.99
TIRAMISU                7.49

SUBTOTAL               39.47
HST (13%)               5.13
TOTAL                  44.60

THANK YOU - COME AGAIN!`;

const FIXTURE_GAS_STATION = `SHELL FUEL STATION
9900 HIGHWAY 1

12/05/2023

FUEL                   42.68
SUBTOTAL               42.68
STATE TAX               0.00
TOTAL                  42.68

CREDIT CARD APPROVED`;

const FIXTURE_COFFEE = `STARBUCKS COFFEE
321 COFFEE LANE

Date: 11/30/2023

GRANDE CARAMEL LATTE   5.45
BLUEBERRY MUFFIN       3.25
CAKE POP               2.95

Sub Total             11.65
Tax                    0.96
Total                 12.61`;

const FIXTURE_NOISY = `R1VER CAFE

BURGER          8.5O
FR1ES           3.OO`;

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("Fast-food receipt (McDonald's)", () => {
  let result;
  beforeEach(() => { result = parseReceipt(FIXTURE_FAST_FOOD); });

  test("extracts merchant", () => {
    expect(result.merchant).toBeTruthy();
    expect(result.merchant.toUpperCase()).toContain("MCDONALD");
  });

  test("extracts date as YYYY-MM-DD", () => {
    expect(result.date).toBe("2024-03-15");
  });

  test("extracts total", () => {
    expect(result.total).toBeCloseTo(11.55, 1);
  });

  test("extracts tax", () => {
    expect(result.tax).toBeCloseTo(0.88, 1);
  });

  test("extracts subtotal", () => {
    expect(result.subtotal).toBeCloseTo(10.67, 1);
  });

  test("extracts line items", () => {
    expect(result.lineItems.length).toBeGreaterThanOrEqual(3);
  });

  test("confidence merchant is high", () => {
    expect(result.confidence.merchant).toBe("high");
  });
});

describe("Supermarket receipt (Walmart)", () => {
  let result;
  beforeEach(() => { result = parseReceipt(FIXTURE_SUPERMARKET); });

  test("extracts merchant", () => {
    expect(result.merchant.toUpperCase()).toContain("WALMART");
  });

  test("extracts date", () => {
    expect(result.date).toBe("2024-01-22");
  });

  test("extracts total", () => {
    expect(result.total).toBeCloseTo(20.0, 1);
  });

  test("has at least 4 line items", () => {
    expect(result.lineItems.length).toBeGreaterThanOrEqual(4);
  });

  test("subtotal + tax ~ total", () => {
    if (result.subtotal && result.tax && result.total) {
      expect(Math.abs(result.subtotal + result.tax - result.total)).toBeLessThan(0.05);
    }
  });
});

describe("Restaurant receipt with tax (Olive Garden)", () => {
  let result;
  beforeEach(() => { result = parseReceipt(FIXTURE_RESTAURANT); });

  test("extracts merchant", () => {
    expect(result.merchant).toBeTruthy();
  });

  test("extracts date", () => {
    expect(result.date).toBe("2023-12-20");
  });

  test("extracts total >= subtotal", () => {
    expect(result.total).toBeGreaterThanOrEqual(result.subtotal || 0);
  });

  test("has line items", () => {
    expect(result.lineItems.length).toBeGreaterThanOrEqual(2);
  });
});

describe("Gas station receipt (Shell)", () => {
  let result;
  beforeEach(() => { result = parseReceipt(FIXTURE_GAS_STATION); });

  test("extracts merchant with Shell", () => {
    expect(result.merchant.toUpperCase()).toContain("SHELL");
  });

  test("extracts date", () => {
    expect(result.date).toBe("2023-12-05");
  });

  test("extracts total", () => {
    expect(result.total).toBeCloseTo(42.68, 1);
  });
});

describe("Coffee shop receipt (Starbucks)", () => {
  let result;
  beforeEach(() => { result = parseReceipt(FIXTURE_COFFEE); });

  test("extracts merchant", () => {
    expect(result.merchant.toUpperCase()).toContain("STARBUCKS");
  });

  test("extracts date", () => {
    expect(result.date).toBe("2023-11-30");
  });

  test("extracts total", () => {
    expect(result.total).toBeCloseTo(12.61, 1);
  });

  test("extracts latte price in line items", () => {
    const prices = result.lineItems.map((i) => i.price);
    expect(prices.some((p) => Math.abs(p - 5.45) < 0.01)).toBe(true);
  });
});

describe("Noisy OCR receipt", () => {
  let result;
  beforeEach(() => { result = parseReceipt(FIXTURE_NOISY); });

  test("does not throw", () => {
    expect(result).toBeDefined();
  });

  test("has a merchant (first line)", () => {
    expect(result.merchant).toBeTruthy();
  });
});

describe("Edge cases", () => {
  test("empty string returns empty result", () => {
    const r = parseReceipt("");
    expect(r.merchant).toBeNull();
    expect(r.total).toBeNull();
    expect(r.lineItems).toHaveLength(0);
  });

  test("no date sets confidence to low", () => {
    const r = parseReceipt("STORE NAME\nITEM 5.00\nTOTAL 5.00");
    expect(r.confidence.date).toBe("low");
  });

  test("confidence.total is low when no total found", () => {
    const r = parseReceipt("STORE NAME\nSOME ITEM\n2024-01-01");
    expect(r.confidence.total).toBe("low");
  });
});
