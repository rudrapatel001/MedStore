import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  listShelves,
  createShelf,
  updateShelf,
  deleteShelf,
  addMedicineToShelf,
  removeMedicineFromShelf,
} from "./shelf.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listShelves);
router.post("/", createShelf);
router.patch("/:id", updateShelf);
router.delete("/:id", deleteShelf);

router.post("/:id/medicines", addMedicineToShelf);
router.delete("/:id/medicines/:medicineId", removeMedicineFromShelf);

export default router;
