import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware.js";
import { getRegistrations } from "../controllers/registrationController.js";

const router = Router();

router.get("/", authenticate, getRegistrations);

export default router;
