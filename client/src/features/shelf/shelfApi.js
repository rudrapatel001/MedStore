import { apiRequest } from "../../services/api";

export function fetchShelves() {
  return apiRequest("/shelves");
}

export function createShelf(payload) {
  return apiRequest("/shelves", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateShelf(id, payload) {
  return apiRequest(`/shelves/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteShelf(id) {
  return apiRequest(`/shelves/${id}`, {
    method: "DELETE",
  });
}

export function addMedicineToShelf(shelfId, medicineId) {
  return apiRequest(`/shelves/${shelfId}/medicines`, {
    method: "POST",
    body: JSON.stringify({ medicineId }),
  });
}

export function removeMedicineFromShelf(shelfId, medicineId) {
  return apiRequest(`/shelves/${shelfId}/medicines/${medicineId}`, {
    method: "DELETE",
  });
}
