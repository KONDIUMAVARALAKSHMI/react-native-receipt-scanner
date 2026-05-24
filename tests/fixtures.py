"""
Test fixtures: raw OCR text strings representing different receipt formats.
These simulate the output that would come from ML Kit on-device OCR.
"""

# ── Fixture 1: Simple fast-food receipt (McDonald's) ──────────────────────────
FIXTURE_FAST_FOOD = """MCDONALD'S
123 MAIN STREET
ANYTOWN, USA 12345
Tel: (555) 123-4567

Date: 03/15/2024
Order #: 4821
Cashier: JOHN

CHEESEBURGER          1.99
HAPPY MEAL            4.50
LARGE FRIES           2.29
MEDIUM COKE           1.89

SUBTOTAL              10.67
TAX                    0.88
TOTAL                 11.55

CASH                  15.00
CHANGE                 3.45

Thank you for visiting McDonald's!
"""

# ── Fixture 2: Supermarket receipt (Walmart) ──────────────────────────────────
FIXTURE_SUPERMARKET = """WALMART SUPERCENTER
456 SHOPPING BLVD
METRO CITY, TX 77001

CASHIER: SARAH         REG: 12
DATE: 01/22/2024       TIME: 14:35

BREAD WHOLE GRAIN          3.48 F
MILK 1 GALLON              3.98 F
EGGS 12 COUNT              2.97 F
BUTTER SALTED              4.27 F
ORANGE JUICE               3.78 F
CHICKEN BREAST 2LB         8.96 F
PASTA PENNE                1.28 F
TOMATO SAUCE               1.48 F
SHAMPOO                    5.97
DISH SOAP                  2.97
PAPER TOWELS               8.97

SUBTOTAL                  47.11
SALES TAX (8.25%)          3.89
TOTAL                     51.00

VISA ENDING 1234          51.00

ITEMS PURCHASED: 11
THANK YOU FOR SHOPPING AT WALMART
"""

# ── Fixture 3: Restaurant receipt with tip ────────────────────────────────────
FIXTURE_RESTAURANT = """THE OLIVE GARDEN
789 RESTAURANT ROW
DOWNTOWN DISTRICT

SERVER: JESSICA        TABLE: 14
DATE: 12/20/2023

SOUP OF THE DAY         6.99
BREADSTICKS             0.00
CHICKEN ALFREDO        16.99
FETTUCCINE PRIMAVERA   14.99
TIRAMISU                7.49
SOFT DRINK X2           5.98

SUBTOTAL               52.44
HST (13%)               6.82
TOTAL                  59.26

TIP (18%)              10.67
TOTAL WITH TIP         69.93

THANK YOU - COME AGAIN!
"""

# ── Fixture 4: Gas station receipt ────────────────────────────────────────────
FIXTURE_GAS_STATION = """SHELL FUEL STATION
9900 HIGHWAY 1
ROADSIDE, CA 90210

12/05/2023 09:42 AM
PUMP: 4
TRANS: 00123456

UNLEADED REGULAR
GALLONS: 12.345
PRICE/GAL: $3.459

FUEL                   42.68
SUBTOTAL               42.68
STATE TAX               0.00
TOTAL                  42.68

CREDIT CARD
VISA **** 5678
AUTH: 123456
APPROVED

KEEP THIS RECEIPT FOR YOUR RECORDS
"""

# ── Fixture 5: Coffee shop receipt ────────────────────────────────────────────
FIXTURE_COFFEE = """STARBUCKS COFFEE
321 COFFEE LANE
CAFE DISTRICT

Date: 11/30/2023
Time: 08:15 AM
Cashier: MIKE
Store #: 08421

GRANDE CARAMEL LATTE   5.45
BLUEBERRY MUFFIN       3.25
CAKE POP               2.95

Sub Total             11.65
Tax                    0.96
Total                 12.61

VISA *0012            12.61
Change                 0.00

Thank you! See you tomorrow!
"""

# ── Fixture 6: Pharmacy receipt (CVS) ─────────────────────────────────────────
FIXTURE_PHARMACY = """CVS PHARMACY
555 HEALTH AVENUE
WELLNESS CITY, FL 33101

02-14-2024
STORE: 8765  REG: 03
CASHIER: 002

ADVIL 200MG 100CT           9.99
BANDAGES BOX               4.49
VITAMIN C 500MG             7.99
HAND SANITIZER              2.99
COUGH SYRUP                 6.49

SUBTOTAL                   31.95
SALES TAX                   2.24
TOTAL                      34.19

CASH PAYMENT               35.00
YOUR CHANGE                 0.81

ExtraCare Savings:  $2.50
www.cvs.com
"""

# ── Fixture 7: Ambiguous / noisy OCR receipt (low confidence scenario) ────────
FIXTURE_NOISY = """
R1VER CAFE
0rder #1234

BURGER          8.5O
FR1ES           3.OO
DR1NK           2.5O

SUB             14.OO
TAX             1.2O
T0TAL           l5.2O

PAY             20.OO
CHNG            4.8O
"""

ALL_FIXTURES = {
    "fast_food": FIXTURE_FAST_FOOD,
    "supermarket": FIXTURE_SUPERMARKET,
    "restaurant": FIXTURE_RESTAURANT,
    "gas_station": FIXTURE_GAS_STATION,
    "coffee": FIXTURE_COFFEE,
    "pharmacy": FIXTURE_PHARMACY,
    "noisy": FIXTURE_NOISY,
}
