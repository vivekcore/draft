import { Router } from "express";
import { userController } from "../controllers/user.controller.js";

const router: Router = Router();

// Password-based account routes are intentionally no longer exposed.
// The app uses temporary guest identities for room ownership and chat.
router.post("/guest", userController.GuestSession);

export default router;
