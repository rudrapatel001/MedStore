import { getDashboardSummary } from "./dashboard.service.js";

export async function getDashboard(req, res) {
  const dashboard = await getDashboardSummary(req.user.storeId);
  res.json({ success: true, dashboard });
}
