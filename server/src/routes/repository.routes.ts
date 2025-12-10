import { Router } from "express";
import {
  syncRepositories,
  getRepositories,
  getFeaturedRepositories,
  updateRepository,
  bulkUpdateFeatured,
  linkSkillToRepository,
  unlinkSkillFromRepository,
} from "../controllers/repository.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Repository sync and management
router.post("/repositories/sync", authMiddleware, syncRepositories);
router.get("/repositories", authMiddleware, getRepositories);
router.get("/repositories/featured/:userId", getFeaturedRepositories);
router.patch("/repositories/:repositoryId", authMiddleware, updateRepository);
router.post("/repositories/featured/bulk", authMiddleware, bulkUpdateFeatured);

// Skill linking
router.post("/repositories/:repositoryId/skills", authMiddleware, linkSkillToRepository);
router.delete("/repositories/:repositoryId/skills/:skillId", authMiddleware, unlinkSkillFromRepository);

export default router;
