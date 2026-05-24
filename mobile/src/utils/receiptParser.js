/**
 * Receipt Parsing Engine – JavaScript (React Native)
 *
 * Converts raw OCR text (from ML Kit) into structured expense data entirely
 * on-device. No network calls are made during this process.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const TOTAL_KEYWORDS = [
  "grand total",
  "total due",
  "amount due",
  "balance due",
  "total amount",
  "total",
];

const SUBTOTAL_KEYWORDS = ["subtotal", "sub total", "sub-total", "net total"];

const TAX_KEYWORDS = ["sales tax", "state tax", "hst", "gst", "vat", "tax"];

const SKIP_KEYWORDS = [
  "change",
  "cash",
  "card",
  "visa",
  "mastercard",
  "amex",
  "discover",
  "receipt",
  "thank",
  "welcome",
  "phone",
  "www",
  "tel",
  "fax",
  "reg:",
  "cashier",
  "transaction",
  "auth",
  "approved",
  "store #",
  "items purchased",
  "extracare",
  "points",
];

const PRICE_RE = /\$?\s*(\d{1,5}[.,]\d{2})\b/g;

const DATE_PATTERNS = [
  // MM/DD/YYYY or MM-DD-YYYY
  { re: /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/, fmt: "mdy4" },
  // YYYY-MM-DD
  { re: /\b(\d{4})[/-](\d{1,2})[/-](\d{1,2})\b/, fmt: "ymd" },
  // MM/DD/YY
  { re: /\b(\d{1,2})[/-](\d{1,2})[/-](\d{2})\b/, fmt: "mdy2" },
  // DD Mon YYYY
  {
    re: /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b/i,
    fmt: "dmy",
  },
  // Mon DD, YYYY
  {
    re: /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})\b/i,
    fmt: "mdy_word",
  },
];

const MONTH_MAP = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function cleanPrice(s) {
  return parseFloat(s.replace(",", ""));
}

function extractLastPrice(line) {
  const re = /\$?\s*(\d{1,5}[.,]\d{2})\b/g;
  let match;
  let last = null;
  while ((match = re.exec(line)) !== null) {
    last = match[1];
  }
  return last !== null ? cleanPrice(last) : null;
}

function parseDate(text) {
  for (const { re, fmt } of DATE_PATTERNS) {
    const m = re.exec(text);
    if (!m) continue;
    try {
      let year, month, day;
      if (fmt === "ymd") {
        [, year, month, day] = m;
      } else if (fmt === "mdy4") {
        [, month, day, year] = m;
      } else if (fmt === "mdy2") {
        [, month, day, year] = m;
        year = "20" + year;
      } else if (fmt === "dmy") {
        [, day, month, year] = m;
        month = MONTH_MAP[month.toLowerCase().slice(0, 3)];
      } else if (fmt === "mdy_word") {
        [, month, day, year] = m;
        month = MONTH_MAP[month.toLowerCase().slice(0, 3)];
      }
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    } catch {
      continue;
    }
  }
  return null;
}

function containsAny(line, keywords) {
  const lower = line.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Parser
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse raw OCR text from a receipt into structured data.
 *
 * @param {string} rawText  Raw string output from ML Kit Text Recognition
 * @returns {ParsedReceipt}
 */
export function parseReceipt(rawText) {
  const result = {
    merchant: null,
    date: null,
    lineItems: [],
    subtotal: null,
    tax: null,
    total: null,
    confidence: {
      merchant: "low",
      date: "low",
      total: "low",
      tax: "low",
      subtotal: "low",
      lineItems: "low",
    },
    rawText,
  };

  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return result;

  // ── 1. Merchant: first non-empty line ──────────────────────────────────────
  result.merchant = lines[0];
  result.confidence.merchant = "high";

  // ── 2. Date ────────────────────────────────────────────────────────────────
  result.date = parseDate(rawText);
  result.confidence.date = result.date ? "high" : "low";

  // ── 3. Totals / tax ────────────────────────────────────────────────────────
  const totalCandidates = [];
  const subtotalCandidates = [];
  const taxCandidates = [];

  for (const line of lines) {
    const lower = line.toLowerCase();
    const price = extractLastPrice(line);
    if (price === null) continue;

    if (containsAny(line, TOTAL_KEYWORDS) && !containsAny(line, SUBTOTAL_KEYWORDS)) {
      totalCandidates.push(price);
    } else if (containsAny(line, SUBTOTAL_KEYWORDS)) {
      subtotalCandidates.push(price);
    } else if (containsAny(line, TAX_KEYWORDS)) {
      taxCandidates.push(price);
    }
  }

  if (totalCandidates.length > 0) {
    result.total = Math.max(...totalCandidates);
    result.confidence.total = totalCandidates.length === 1 ? "high" : "medium";
  }
  if (subtotalCandidates.length > 0) {
    result.subtotal = subtotalCandidates[0];
    result.confidence.subtotal = "high";
  }
  if (taxCandidates.length > 0) {
    result.tax = taxCandidates[0];
    result.confidence.tax = "high";
  }

  // ── 4. Line items ──────────────────────────────────────────────────────────
  const lineItemRe = /^(.+?)\s+\$?\s*(\d{1,5}[.,]\d{2})\s*$/;

  for (const line of lines) {
    if (containsAny(line, [...TOTAL_KEYWORDS, ...SUBTOTAL_KEYWORDS, ...TAX_KEYWORDS, ...SKIP_KEYWORDS])) {
      continue;
    }
    const m = lineItemRe.exec(line);
    if (m) {
      const description = m[1].trim();
      const price = cleanPrice(m[2]);
      // Filter out very short descriptions or pure numbers
      if (description.length < 2 || /^\d+$/.test(description)) continue;
      result.lineItems.push({ description, price });
    }
  }

  if (result.lineItems.length > 0) result.confidence.lineItems = "high";

  // ── 5. Validation ─────────────────────────────────────────────────────────
  if (result.subtotal !== null && result.tax !== null && result.total !== null) {
    const computed = Math.round((result.subtotal + result.tax) * 100) / 100;
    if (Math.abs(computed - result.total) < 0.02) {
      result.confidence.total = "high";
      result.confidence.tax = "high";
    } else {
      result.confidence.total = "low";
    }
  }

  if (result.total === null) result.confidence.total = "low";

  return result;
}

/**
 * Process ML Kit OCR result blocks into a single string.
 * Sorts blocks top-to-bottom by Y position.
 *
 * @param {Array} blocks  result.blocks from ML Kit TextRecognition.recognize()
 * @returns {string}
 */
export function processOCRBlocks(blocks) {
  if (!blocks || blocks.length === 0) return "";
  const sorted = [...blocks].sort((a, b) => {
    const aTop = a.frame?.top ?? a.cornerPoints?.[0]?.y ?? 0;
    const bTop = b.frame?.top ?? b.cornerPoints?.[0]?.y ?? 0;
    return aTop - bTop;
  });
  return sorted.map((b) => b.text).join("\n");
}
