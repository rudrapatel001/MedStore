import { apiRequest } from "../../services/api";

export function fetchMedicineTypes() {
  return apiRequest("/medicine-types");
}

export function createMedicineType(name) {
  return apiRequest("/medicine-types", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function deleteMedicineType(id) {
  return apiRequest(`/medicine-types/${id}`, {
    method: "DELETE",
  });
}

export function fetchMedicines({ search = "", typeId = "" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (typeId) params.set("typeId", typeId);

  const query = params.toString();
  return apiRequest(`/medicines${query ? `?${query}` : ""}`);
}

export function createMedicine(payload) {
  return apiRequest("/medicines", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateMedicine(id, payload) {
  return apiRequest(`/medicines/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteMedicine(id) {
  return apiRequest(`/medicines/${id}`, {
    method: "DELETE",
  });
}
