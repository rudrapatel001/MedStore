import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { prisma } from "./config/db.js";
import authRoutes from "./modules/auth/auth.routes.js";
import medicineTypeRoutes from "./modules/medicine-types/medicine-types.routes.js";
import medicineRoutes from "./modules/medicines/medicines.routes.js";
import shelfRoutes from "./modules/shelf/shelf.routes.js";
import sellsRoutes from "./modules/sells/sells.routes.js";
import expensesRoutes from "./modules/expenses/expenses.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

const app = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.get("/api/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({
    success: true,
    message: "Express API and PostgreSQL are connected!",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/medicine-types", medicineTypeRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/shelves", shelfRoutes);
app.use("/api/sells", sellsRoutes);
app.use("/api/expenses", expensesRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use(errorMiddleware);

export default app;
