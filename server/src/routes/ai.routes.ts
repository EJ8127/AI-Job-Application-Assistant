import { Router } from "express";
import * as aiController from "../controllers/ai.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { analyzeInterviewResponse } from "../controllers/ai.controller";

const router = Router();

router.post("/resume/tailor", aiController.generateTailoredResume);
router.post("/resume/:resumeId/tailor-to-job", aiController.tailorResumeToJob);
router.post(
    "/resume/parse",
    aiController.upload.single("file"),
    aiController.parseResumeFromFile
);
router.post("/cover-letter/generate", aiController.generateCoverLetter);
router.post("/company-research", aiController.researchCompany);
router.post("/editing-suggestions", aiController.getEditingSuggestions);
router.post("/experience-analysis", aiController.analyzeExperienceRelevance);
router.post("/job/extract-from-url", aiController.extractJobFromUrl);
router.get(
  "/job-matching/preferences",
  authMiddleware,
  aiController.getJobMatchPreferences
);
router.put(
  "/job-matching/preferences",
  authMiddleware,
  aiController.updateJobMatchPreferences
);
router.get(
  "/job-matching/history/:jobId",
  authMiddleware,
  aiController.getJobMatchHistory
);
router.get(
  "/job-matching/comparison",
  authMiddleware,
  aiController.getJobMatchComparison
);
router.get(
  "/job-matching/export",
  authMiddleware,
  aiController.exportJobMatchAnalysis
);
router.post("/job-matching/analyze", authMiddleware, aiController.analyzeJobMatch);
router.post("/skills-gap/analyze", authMiddleware, aiController.analyzeSkillsGap);
router.get("/skills-gap/progress/:jobId", authMiddleware, aiController.getSkillsGapProgress);
router.get("/skills-gap/trends", authMiddleware, aiController.getSkillsGapTrends);
router.post("/interview-insights/analyze", authMiddleware, aiController.getInterviewInsights);
router.put(
  '/interview-insights/checklist',
  authMiddleware,
  aiController.updateChecklistItem
);

router.put(
  '/interview-insights/checklist/bulk',
  authMiddleware,
  aiController.updateChecklistBulk
);
router.post("/interview/analyze", analyzeInterviewResponse);
router.post("/referral-template/generate", authMiddleware, aiController.generateReferralTemplate);

// Informational interview AI routes
router.post("/informational-interview/outreach-template", authMiddleware, aiController.generateInformationalInterviewOutreach);
router.post("/informational-interview/preparation-framework", authMiddleware, aiController.generateInformationalInterviewPreparation);
router.post("/informational-interview/follow-up-template", authMiddleware, aiController.generateInformationalInterviewFollowUp);

router.post(
  "/mock-interview/generate-questions",
  aiController.generateMockInterviewQuestions
);

router.post(
  "/mock-interview/evaluate-response",
  aiController.evaluateMockInterviewResponse
);

router.post(
  "/mock-interview/generate-summary",
  aiController.generateMockInterviewSummary
);

router.get(
  '/interview-analytics/overview',
  authMiddleware,
  aiController.getInterviewAnalyticsOverview
);

router.get(
  '/interview-analytics/trends',
  authMiddleware,
  aiController.getInterviewAnalyticsTrends
);

router.get(
  '/interview-analytics/format-analysis',
  authMiddleware,
  aiController.getInterviewFormatAnalysis
);

router.get(
  '/interview-analytics/insights',
  authMiddleware,
  aiController.getInterviewAnalyticsInsights
);

router.post('/follow-up/generate', authMiddleware, aiController.generateFollowUpEmail);

// LinkedIn integration routes
router.post("/linkedin/message", authMiddleware, aiController.generateLinkedInMessage);
router.post("/linkedin/optimization", authMiddleware, aiController.generateLinkedInOptimization);
router.post("/linkedin/networking-strategy", authMiddleware, aiController.generateNetworkingStrategy);
router.post("/linkedin/content-strategy", authMiddleware, aiController.generateContentSharingStrategy);
router.post("/linkedin/networking-campaign", authMiddleware, aiController.generateNetworkingCampaign);

/**
 * POST /api/salary-negotiation/market-research
 * Research market salary data for a specific role and location
 */
router.post('/market-research', aiController.researchMarketSalary);

/**
 * POST /api/salary-negotiation/talking-points
 * Generate negotiation talking points and scripts
 */
router.post('/talking-points', aiController.generateNegotiationPoints);

/**
 * POST /api/salary-negotiation/evaluate-offers
 * Evaluate and compare multiple compensation offers
 */
router.post('/evaluate-offers', aiController.evaluateCompensation);

/**
 * POST /api/salary-negotiation/counter-offer
 * Generate counteroffer strategy and script
 */
router.post('/counter-offer', aiController.generateCounterOffer);


export default router;
