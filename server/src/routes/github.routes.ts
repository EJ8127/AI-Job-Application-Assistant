import { Router } from "express";
import { githubAuth, githubCallback, disconnectGithub } from "../controllers/github.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

// OAuth routes
// Note: /auth/github does NOT use authMiddleware because session cookies aren't sent on cross-origin redirects.
// Instead, the controller verifies the Firebase ID token passed as a query parameter.
router.get("/auth/github", githubAuth);
router.get("/auth/github/callback", githubCallback); // No auth middleware - uses cookie from initial auth
router.post("/auth/github/disconnect", authMiddleware, disconnectGithub);

export default router;
