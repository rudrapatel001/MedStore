import { apiRequest } from "../../services/api";

export function fetchExpenses({
  search = "",
  category = "",
  paymentMode = "",
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (category) params.set("category", category);
  if (paymentMode) params.set("paymentMode", paymentMode);

  const query = params.toString();
  return apiRequest(`/expenses${query ? `?${query}` : ""}`);
}

export function createExpense(payload) {
  return apiRequest("/expenses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateExpense(id, payload) {
  return apiRequest(`/expenses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteExpense(id) {
  return apiRequest(`/expenses/${id}`, {
    method: "DELETE",
  });
}
