import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import * as responseTimeController from "../controllers/responseTime.controller";

const router = Router();

router.get("/stats", authMiddleware, responseTimeController.getStats);
router.get("/trends", authMiddleware, responseTimeController.getTrends);
router.get(
  "/pending-exceeding-average",
  authMiddleware,
  responseTimeController.getPendingExceedingAverage
);
router.post(
  "/manual-entry/:jobId",
  authMiddleware,
  responseTimeController.manualEntry
);
router.get(
  "/days-since/:jobId",
  authMiddleware,
  responseTimeController.getDaysSince
);

export default router;

