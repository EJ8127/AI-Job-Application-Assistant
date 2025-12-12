import { Router } from "express";
import * as certificationController from "../controllers/certification.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Protected routes (require authentication)
router.post("/", authMiddleware, certificationController.createCertification);
router.get("/user/:userId", authMiddleware, certificationController.getCertificationsByUserId);
router.put("/reorder", authMiddleware, certificationController.reorderCertifications);

// Badge image upload route
router.post(
  "/upload-badge",
  authMiddleware,
  certificationController.uploadBadgeImage,
  certificationController.uploadBadge
);

// Delete badge image route
router.delete("/:id/badge", authMiddleware, certificationController.deleteBadgeImage);

router.get("/:id", authMiddleware, certificationController.getCertification);
router.patch("/:id", authMiddleware, certificationController.updateCertification);
router.delete("/:id", authMiddleware, certificationController.deleteCertification);

// Public route (for viewing public profiles)
router.get("/public/:userId", certificationController.getPublicCertifications);

export default router;
