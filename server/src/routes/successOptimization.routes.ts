import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import * as successOptimizationController from "../controllers/successOptimization.controller";

const router = Router();

router.get(
  "/dashboard",
  authMiddleware,
  successOptimizationController.getDashboard
);
router.get(
  "/metrics",
  authMiddleware,
  successOptimizationController.getMetrics
);
router.get(
  "/material-performance",
  authMiddleware,
  successOptimizationController.getMaterialPerformance
);
router.get(
  "/timing-analysis",
  authMiddleware,
  successOptimizationController.getTimingAnalysis
);
router.get(
  "/recommendations",
  authMiddleware,
  successOptimizationController.getRecommendations
);
router.get("/trends", authMiddleware, successOptimizationController.getTrends);

export default router;

