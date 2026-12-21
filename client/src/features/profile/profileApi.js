import { apiRequest } from "../../services/api";

export function fetchProfile() {
  return apiRequest("/profile");
}

export function updateProfile(payload) {
  return apiRequest("/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function changePassword(payload) {
  return apiRequest("/profile/password", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
