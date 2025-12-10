import { Router } from "express";
import { githubAuth, githubCallback, disconnectGithub } from "../controllers/github.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

// OAuth routes
router.get("/auth/github", authMiddleware, githubAuth);
router.get("/auth/github/callback", githubCallback); // No auth middleware - uses cookie from initial auth
router.post("/auth/github/disconnect", authMiddleware, disconnectGithub);

export default router;
