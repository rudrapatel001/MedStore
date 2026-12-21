import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { prisma } from "./config/db.js";
import authRoutes from "./modules/auth/auth.routes.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

const app = express();

// Allow React frontend to send requests & cookies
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

// Global error handler (must stay at the bottom)
app.use(errorMiddleware);

export default app;
