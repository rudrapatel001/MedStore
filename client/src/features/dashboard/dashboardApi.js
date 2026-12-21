import { apiRequest } from "../../services/api";

export function fetchDashboard() {
  return apiRequest("/dashboard");
}
