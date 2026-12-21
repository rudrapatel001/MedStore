import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  listMedicines,
  createMedicine,
  updateMedicine,
  deleteMedicine,
} from "./medicines.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listMedicines);
router.post("/", createMedicine);
router.patch("/:id", updateMedicine);
router.delete("/:id", deleteMedicine);

export default router;
