// routes/jobOpportunity.routes.ts
import { Router } from "express";
import * as jobOpportunityController from "../controllers/jobOpportunity.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { CachePresets } from "../middleware/cache/cache.middleware";

const router = Router();

router.post("/", authMiddleware, jobOpportunityController.createJobOpportunity);
// IMPORTANT: Specific routes must come before parameterized routes
router.get(
  "/user/:userId",
  authMiddleware,
  // Removed caching - job data changes frequently
  jobOpportunityController.getJobOpportunitiesByUserId
);
router.get("/:id", authMiddleware, jobOpportunityController.getJobOpportunity);
router.patch(
  "/:id",
  authMiddleware,
  jobOpportunityController.updateJobOpportunity
);
router.delete(
  "/:id",
  authMiddleware,
  jobOpportunityController.deleteJobOpportunity
);

export default router;
