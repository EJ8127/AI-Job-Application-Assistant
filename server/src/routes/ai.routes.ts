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
router.post("/application-quality/analyze", authMiddleware, aiController.analyzeApplicationQuality);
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
router.get(
  '/interview-analytics/strengths-weaknesses',
  authMiddleware,
  aiController.getInterviewStrengthsWeaknesses
);
router.get(
  '/skills-demand-analysis',
  authMiddleware,
  aiController.getSkillsDemandAnalysis
);

// Time management analytics routes (UC-103, Act 3.3)
router.post(
  '/time-management/activity',
  authMiddleware,
  aiController.saveJobSearchActivity
);
router.get(
  '/time-management/analytics',
  authMiddleware,
  aiController.getTimeManagementAnalytics
);

router.post('/follow-up/generate', authMiddleware, aiController.generateFollowUpEmail);

// Job search performance analytics routes
router.get(
  '/job-search-performance',
  authMiddleware,
  aiController.getJobSearchPerformance
);

router.get(
  '/application-success-rate',
  authMiddleware,
  aiController.getApplicationSuccessRate
);

// Interview response practice routes (UC-084)
router.post(
  '/interview-practice/save',
  authMiddleware,
  aiController.saveInterviewPractice
);
router.get(
  '/interview-practice/history',
  authMiddleware,
  aiController.getInterviewPracticeHistory
);
router.get(
  '/interview-practice/trends',
  authMiddleware,
  aiController.getInterviewPracticeTrends
);
router.put(
  '/interview-practice/:id',
  authMiddleware,
  aiController.updateInterviewPractice
);
router.delete(
  '/interview-practice/:id',
  authMiddleware,
  aiController.deleteInterviewPractice
);
router.get(
  '/interview-practice/gaps',
  authMiddleware,
  aiController.getInterviewPracticeGaps
);
router.post(
  '/interview-practice/suggest',
  authMiddleware,
  aiController.suggestBestResponses
);
router.post(
  '/interview-practice/export',
  authMiddleware,
  aiController.exportInterviewResponses
);
router.post(
  '/interview-practice/link',
  authMiddleware,
  aiController.linkPracticeToInterview
);
router.get(
  '/interview-practice/correlation',
  authMiddleware,
  aiController.getPracticeInterviewCorrelation
);

// Interview confidence tracking routes (UC-098)
router.post(
  '/interview-confidence',
  authMiddleware,
  aiController.saveInterviewConfidence
);
router.get(
  '/interview-confidence/trends',
  authMiddleware,
  aiController.getInterviewConfidenceTrends
);

// Interview feedback themes routes (UC-098)
router.get(
  '/interview-feedback-themes',
  authMiddleware,
  aiController.getInterviewFeedbackThemes
);

// Job search goals routes (UC-096)
router.post(
  '/job-goals',
  authMiddleware,
  aiController.createJobSearchGoal
);
router.get(
  '/job-goals',
  authMiddleware,
  aiController.getJobSearchGoals
);
router.patch(
  '/job-goals/:id',
  authMiddleware,
  aiController.updateJobSearchGoal
);
router.get(
  '/industry-benchmarks',
  authMiddleware,
  aiController.getIndustryBenchmarks
);

// Networking ROI routes (UC-099)
router.get(
  '/networking-roi',
  authMiddleware,
  aiController.getNetworkingROI
);

// Salary progression routes (UC-100)
router.get(
  '/salary-progression',
  authMiddleware,
  aiController.getSalaryProgression
);

// LinkedIn integration routes
router.post("/linkedin/message", authMiddleware, aiController.generateLinkedInMessage);
router.post("/linkedin/optimization", authMiddleware, aiController.generateLinkedInOptimization);
router.post("/linkedin/networking-strategy", authMiddleware, aiController.generateNetworkingStrategy);
router.post("/linkedin/content-strategy", authMiddleware, aiController.generateContentSharingStrategy);
router.post("/linkedin/networking-campaign", authMiddleware, aiController.generateNetworkingCampaign);

// Relationship maintenance AI routes
router.post("/relationship/check-in", authMiddleware, aiController.generateRelationshipCheckIn);
router.post("/relationship/congratulations", authMiddleware, aiController.generateCongratulationsMessage);
router.post("/relationship/industry-news", authMiddleware, aiController.generateIndustryNewsMessage);
router.post("/relationship/thank-you", authMiddleware, aiController.generateThankYouMessage);
router.post("/relationship/activities", authMiddleware, aiController.generateRelationshipActivities);

export default router;
