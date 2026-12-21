import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  listMedicineTypes,
  createMedicineType,
  deleteMedicineType,
} from "./medicine-types.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listMedicineTypes);
router.post("/", createMedicineType);
router.delete("/:id", deleteMedicineType);

export default router;
