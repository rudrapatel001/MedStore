import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "./expenses.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listExpenses);
router.post("/", createExpense);
router.patch("/:id", updateExpense);
router.delete("/:id", deleteExpense);

export default router;
