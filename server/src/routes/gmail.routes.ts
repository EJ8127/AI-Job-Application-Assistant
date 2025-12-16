import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import {
  gmailAuth,
  gmailCallback,
  getGmailStatus,
  disconnectGmail,
  updateGmailSettings,
  scanEmails,
  getTrackedEmails,
  getEmailsForJob,
  linkEmailToJob,
  markEmailRead,
  archiveEmail,
  resetPlatformDetection,
} from "../controllers/gmail.controller";
import { analyzeEmails, getStatusSuggestion, extractJobDataWithAIController } from "../controllers/emailAnalysis.controller";

const router = Router();

router.get("/auth/gmail", authMiddleware, gmailAuth);
router.get("/auth/gmail/callback", gmailCallback);

router.get("/gmail/status", authMiddleware, getGmailStatus);
router.delete("/gmail/disconnect", authMiddleware, disconnectGmail);
router.patch("/gmail/settings", authMiddleware, updateGmailSettings);

router.post("/gmail/scan", authMiddleware, scanEmails);
router.post("/gmail/analyze", authMiddleware, analyzeEmails);
router.post("/gmail/reset-detection", authMiddleware, resetPlatformDetection);

router.get("/gmail/emails", authMiddleware, getTrackedEmails);
router.get("/gmail/emails/job/:jobId", authMiddleware, getEmailsForJob);

router.patch("/gmail/emails/:emailId/link", authMiddleware, linkEmailToJob);
router.patch("/gmail/emails/:emailId/read", authMiddleware, markEmailRead);
router.patch("/gmail/emails/:emailId/archive", authMiddleware, archiveEmail);

router.get("/gmail/emails/:emailId/suggestion", authMiddleware, getStatusSuggestion);
router.post("/gmail/emails/:emailId/ai-extract", authMiddleware, extractJobDataWithAIController);

export default router;
