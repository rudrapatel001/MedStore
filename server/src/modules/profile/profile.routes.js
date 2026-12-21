import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  getProfile,
  updateProfile,
  changePassword,
} from "./profile.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getProfile);
router.patch("/", updateProfile);
router.patch("/password", changePassword);

export default router;
