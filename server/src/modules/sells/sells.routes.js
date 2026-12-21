import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { listSells, createSell, deleteSell } from "./sells.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listSells);
router.post("/", createSell);
router.delete("/:id", deleteSell);

export default router;
