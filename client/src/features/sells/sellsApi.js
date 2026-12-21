import { apiRequest } from "../../services/api";

export function fetchSells({ search = "", paymentMode = "" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (paymentMode) params.set("paymentMode", paymentMode);

  const query = params.toString();
  return apiRequest(`/sells${query ? `?${query}` : ""}`);
}

export function createSell(payload) {
  return apiRequest("/sells", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteSell(id) {
  return apiRequest(`/sells/${id}`, {
    method: "DELETE",
  });
}
