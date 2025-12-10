import { Router } from "express";
import * as coverLetterController from "../controllers/coverLetter.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.post("/", authMiddleware, coverLetterController.createCoverLetter);
router.get("/:id", authMiddleware, coverLetterController.getCoverLetter);
router.get("/user/:userId", authMiddleware, coverLetterController.getCoverLettersByUserId);
router.get("/job/:jobId", authMiddleware, coverLetterController.getCoverLettersByJobId);
router.patch("/:id", authMiddleware, coverLetterController.updateCoverLetter);
router.delete("/:id", authMiddleware, coverLetterController.deleteCoverLetter);

router.get("/:id/versions", authMiddleware, coverLetterController.getCoverLetterVersions);
router.get("/:id/versions/:versionId", authMiddleware, coverLetterController.getCoverLetterVersion);
router.post("/:id/versions", authMiddleware, coverLetterController.saveCoverLetterVersion);
router.post("/:id/versions/:versionId/restore", authMiddleware, coverLetterController.restoreCoverLetterVersion);

router.patch("/:id/archive", authMiddleware, coverLetterController.archiveCoverLetter);
router.patch("/:id/unarchive", authMiddleware, coverLetterController.unarchiveCoverLetter);

router.get("/stats/performance", authMiddleware, coverLetterController.getCoverLetterPerformanceStats);

export default router;
