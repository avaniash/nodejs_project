import { Router } from "express";
import { register, login, refresh, logout, me } from "../controllers/authController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { validateBody } from "../middlewares/validateRequest.js";
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
} from "../validators/schemas.js";

const router = Router();

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
router.post("/refresh", validateBody(refreshTokenSchema), refresh);
router.post("/logout", validateBody(refreshTokenSchema), logout);
router.get("/me", authenticate, me);

export default router;
