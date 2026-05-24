# Receipt Scanner – Full-Stack On-Device OCR Expense Tracker

A full-stack mobile expense tracker that uses on-device ML (Google ML Kit) for receipt scanning. Built with React Native (Expo), FastAPI, PostgreSQL, and Docker.

---

## 📁 Project Structure

```
receipt-scanner/
├── backend/                  # FastAPI backend
│   ├── app/
│   │   ├── main.py           # API routes
│   │   ├── models.py         # SQLAlchemy ORM models
│   │   ├── schemas.py        # Pydantic schemas
│   │   ├── database.py       # DB connection
│   │   └── category_inference.py  # Merchant → category mapping
│   ├── Dockerfile
│   └── requirements.txt
├── mobile/                   # React Native (Expo) app
│   ├── src/
│   │   ├── screens/
│   │   │   ├── HomeScreen.js
│   │   │   ├── CameraScreen.js
│   │   │   └── ReviewScreen.js
│   │   └── utils/
│   │       ├── receiptParser.js   # On-device parsing engine
│   │       └── api.js             # Backend API calls
│   ├── __tests__/
│   │   └── receiptParser.test.js  # Jest parser tests
│   ├── App.js
│   └── package.json
├── tests/                    # Python pytest suite
│   ├── receipt_parser.py     # Python parser implementation
│   ├── fixtures.py           # 7 raw OCR text fixtures
│   └── test_parser.py        # pytest test cases
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🚀 Quick Start

### 1. Clone & configure environment

```bash
git clone <repo-url>
cd receipt-scanner
cp .env.example .env
```

### 2. Start the backend with Docker

```bash
docker-compose up --build
```

The API will be available at **http://localhost:8000**

- Swagger docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

> **Note:** Both services include healthchecks. The `api` service waits for `db` to be healthy before starting.

### 3. Run the mobile app

```bash
cd mobile
npm install
npx expo start
```

Then scan the QR code with **Expo Go** (iOS or Android).

> **Important:** Update `EXPO_PUBLIC_API_URL` in your environment or create `mobile/.env` with:
> ```
> EXPO_PUBLIC_API_URL=http://<your-computer-ip>:8000
> ```
> (Use your LAN IP, not `localhost`, since the device is on your local network.)

---

## 🧪 Running Tests

### Python parser tests (pytest)

```bash
pip install pytest
pytest tests/ -v
```

Expected: **30+ tests passing** across 7 receipt fixtures.

### JavaScript parser tests (Jest)

```bash
cd mobile
npm install
npm test
```

Expected: **20+ tests passing** across 6 receipt fixtures.

---

## 🔌 API Endpoints

### `POST /expenses` — Create expense
```json
{
  "merchant": "McDonald's",
  "purchase_date": "2024-03-15",
  "line_items": [
    { "description": "CHEESEBURGER", "price": 1.99 }
  ],
  "total": 11.55,
  "tax": 0.88
}
```
Returns `201` with `id` and inferred `category`.

### `GET /expenses` — List all expenses
Returns `200` with array of expense objects.

### `GET /expenses/summary?month=YYYY-MM` — Monthly summary
```json
{
  "month": "2024-03",
  "total_expenses": 150.75,
  "category_summary": {
    "Food": 30.25,
    "Groceries": 120.50
  }
}
```

### `GET /expenses/export?month=YYYY-MM` — CSV export
Downloads `expenses_YYYY-MM.csv` with columns: `id,date,merchant,category,total,tax`

---

## 🏷️ Category Inference

The backend automatically categorises expenses based on merchant name (case-insensitive):

| Keyword | Category |
|---------|----------|
| walmart, kroger, safeway, costco, target... | Groceries |
| mcdonald, burger king, subway, chipotle... | Food |
| starbucks, dunkin, coffee... | Coffee |
| shell, exxon, chevron, bp... | Gas |
| marriott, hilton, uber, lyft, hotel... | Travel |
| cvs, walgreens, pharmacy... | Healthcare |
| netflix, spotify, amazon, cinema... | Entertainment |
| at&t, verizon, comcast... | Utilities |
| *(anything else)* | Uncategorized |

---

## 📱 Mobile App Features

### On-Device OCR (Privacy-First)
- Camera capture with receipt crop guide overlay (1.585 aspect ratio)
- Google ML Kit Text Recognition runs entirely on device
- **No image or text is sent to any cloud vision API**
- Works in airplane mode

### Smart Parsing Engine
- Merchant detection (first prominent line)
- Multi-format date parsing (MM/DD/YYYY, YYYY-MM-DD, DD Mon YYYY, etc.)
- Total / subtotal / tax extraction via keyword + regex matching
- Line item extraction
- Confidence scoring for each field

### Confidence-Based UI
- 🟢 Green border = high confidence
- 🔵 Blue border = medium confidence  
- 🟡 Amber border = low confidence — **please verify**

### `data-testid` Attributes
| Field | testID (normal) | testID (low confidence) |
|-------|-----------------|------------------------|
| Merchant | `merchant-input` | `merchant-input-low-confidence` |
| Date | `date-input` | `date-input-low-confidence` |
| Total | `total-input` | `total-input-low-confidence` |
| Tax | `tax-input` | `tax-input-low-confidence` |
| First line item | `line-item-0` | — |

---

## 🐳 Docker Details

```yaml
services:
  db:   # PostgreSQL 15, healthchecked
  api:  # FastAPI, depends_on db (service_healthy)
```

Both services define `healthcheck`. The API exposes `GET /health` for the health probe.

---

## 🔧 Environment Variables

See `.env.example`:

```env
DATABASE_URL=postgresql://receiptuser:receiptpass@db:5432/receiptsdb
POSTGRES_USER=receiptuser
POSTGRES_PASSWORD=receiptpass
POSTGRES_DB=receiptsdb
API_PORT=8000
ENVIRONMENT=development
SECRET_KEY=your-secret-key-change-in-production
```

---

## 🏗️ Architecture

```
Mobile App (React Native / Expo)
    │
    ├── expo-camera        → Capture image
    ├── expo-image-manipulator → Crop to guide
    ├── @react-native-ml-kit/text-recognition → On-device OCR
    ├── receiptParser.js   → Parse raw text → structured data
    └── fetch()            → POST /expenses (structured JSON only)
                                    │
                               FastAPI Backend
                                    │
                            ┌───────┴───────┐
                         SQLAlchemy      Pydantic
                            │
                        PostgreSQL / SQLite
```
