"""
Category inference based on merchant name keyword matching.
Case-insensitive keyword-to-category mapping.
"""

MERCHANT_CATEGORY_MAP = {
    # Groceries
    "walmart": "Groceries",
    "kroger": "Groceries",
    "safeway": "Groceries",
    "whole foods": "Groceries",
    "trader joe": "Groceries",
    "aldi": "Groceries",
    "publix": "Groceries",
    "costco": "Groceries",
    "target": "Groceries",
    "wegmans": "Groceries",
    "food lion": "Groceries",
    "harris teeter": "Groceries",
    # Food / Restaurants
    "mcdonald": "Food",
    "burger king": "Food",
    "wendy": "Food",
    "subway": "Food",
    "taco bell": "Food",
    "chick-fil-a": "Food",
    "chipotle": "Food",
    "pizza hut": "Food",
    "domino": "Food",
    "kfc": "Food",
    "popeyes": "Food",
    "panera": "Food",
    "olive garden": "Food",
    "applebee": "Food",
    "ihop": "Food",
    "denny": "Food",
    "cinco": "Food",
    "restaurant": "Food",
    "diner": "Food",
    "grill": "Food",
    "cafe": "Food",
    "bistro": "Food",
    # Coffee
    "starbucks": "Coffee",
    "dunkin": "Coffee",
    "tim horton": "Coffee",
    "peet": "Coffee",
    "dutch bros": "Coffee",
    "coffee": "Coffee",
    # Gas
    "shell": "Gas",
    "exxon": "Gas",
    "chevron": "Gas",
    "bp": "Gas",
    "mobil": "Gas",
    "sunoco": "Gas",
    "marathon": "Gas",
    "pilot": "Gas",
    "speedway": "Gas",
    "gas station": "Gas",
    # Travel
    "marriott": "Travel",
    "hilton": "Travel",
    "hyatt": "Travel",
    "airbnb": "Travel",
    "delta": "Travel",
    "united airlines": "Travel",
    "american airlines": "Travel",
    "southwest": "Travel",
    "uber": "Travel",
    "lyft": "Travel",
    "hertz": "Travel",
    "enterprise": "Travel",
    "hotel": "Travel",
    # Healthcare
    "cvs": "Healthcare",
    "walgreen": "Healthcare",
    "rite aid": "Healthcare",
    "pharmacy": "Healthcare",
    "hospital": "Healthcare",
    "clinic": "Healthcare",
    "doctor": "Healthcare",
    # Entertainment
    "netflix": "Entertainment",
    "spotify": "Entertainment",
    "amazon": "Entertainment",
    "apple": "Entertainment",
    "google": "Entertainment",
    "hulu": "Entertainment",
    "disney": "Entertainment",
    "amc": "Entertainment",
    "cinema": "Entertainment",
    "theater": "Entertainment",
    # Utilities
    "at&t": "Utilities",
    "verizon": "Utilities",
    "t-mobile": "Utilities",
    "comcast": "Utilities",
    "xfinity": "Utilities",
    "electric": "Utilities",
    "water": "Utilities",
    "internet": "Utilities",
}


def infer_category(merchant: str) -> str:
    """Infer a spending category from a merchant name using case-insensitive matching."""
    merchant_lower = merchant.lower()
    for keyword, category in MERCHANT_CATEGORY_MAP.items():
        if keyword in merchant_lower:
            return category
    return "Uncategorized"
