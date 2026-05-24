/**
 * API service for communicating with the FastAPI backend.
 */

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

export async function createExpense(expenseData) {
  const response = await fetch(`${API_BASE_URL}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      merchant: expenseData.merchant,
      purchase_date: expenseData.date,
      line_items: expenseData.lineItems.map((item) => ({
        description: item.description,
        price: parseFloat(item.price) || 0,
      })),
      total: parseFloat(expenseData.total) || 0,
      tax: expenseData.tax ? parseFloat(expenseData.tax) : null,
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API error ${response.status}: ${err}`);
  }
  return response.json();
}

export async function getExpenses() {
  const response = await fetch(`${API_BASE_URL}/expenses`);
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}

export async function getMonthlySummary(month) {
  const response = await fetch(`${API_BASE_URL}/expenses/summary?month=${month}`);
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}

export async function exportCSV(month) {
  const response = await fetch(`${API_BASE_URL}/expenses/export?month=${month}`);
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.text();
}
