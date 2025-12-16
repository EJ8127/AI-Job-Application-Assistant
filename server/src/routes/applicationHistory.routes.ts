// routes/applicationHistory.routes.ts
import { Router } from "express";
import * as applicationHistoryController from "../controllers/applicationHistory.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { CachePresets } from "../middleware/cache/cache.middleware";

const router = Router();

router.post(
  "/",
  authMiddleware,
  applicationHistoryController.createApplicationHistory
);
router.get(
  "/:id",
  authMiddleware,
  CachePresets.short,
  applicationHistoryController.getApplicationHistory
);
router.get(
  "/job/:jobId",
  authMiddleware,
  CachePresets.short,
  applicationHistoryController.getApplicationHistoryByJobId
);
router.patch(
  "/:id",
  authMiddleware,
  applicationHistoryController.updateApplicationHistory
);
router.delete(
  "/:id",
  authMiddleware,
  applicationHistoryController.deleteApplicationHistory
);

export default router;
