import { Router } from "express";
import {
  signup,
  login,
  logout,
  me,
  googleStart,
  googleCallback,
} from "./auth.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

router.get("/google", googleStart);
router.get("/google/callback", googleCallback);

export default router;
