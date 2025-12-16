/**
 * Platform Applications Routes
 *
 * API routes for multi-platform application tracking
 */

import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import {
  importApplicationFromEmail,
  batchImportApplications,
  getImportSuggestions,
  manualImportApplication,
  getPlatformStats,
  detectPlatformEmails,
  findJobDuplicates,
  markJobAsDuplicate,
  unmarkJobAsDuplicate,
  getConsolidatedJob,
  scanForDuplicates,
  createApplication,
  exportApplications,
  getApplicationGaps,
  getByPlatform,
} from "../controllers/platformApplications.controller";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// ============================================================================
// APPLICATION CREATION & MANAGEMENT ROUTES
// ============================================================================

/**
 * Create a new application manually (without email)
 * POST /api/platform-applications/create
 * Body: { title, company, platform, location?, industry?, jobType?, postingUrl?, applicationDate?, description?, personalNotes? }
 */
router.post("/create", createApplication);

/**
 * Get platform statistics
 * GET /api/platform-applications/stats
 */
router.get("/stats", getPlatformStats);

/**
 * Get applications grouped by platform
 * GET /api/platform-applications/by-platform
 */
router.get("/by-platform", getByPlatform);

/**
 * Export all applications (JSON or CSV)
 * GET /api/platform-applications/export?format=json|csv
 */
router.get("/export", exportApplications);

/**
 * Identify gaps in application history
 * GET /api/platform-applications/gaps
 */
router.get("/gaps", getApplicationGaps);

// ============================================================================
// EMAIL IMPORT ROUTES
// ============================================================================

/**
 * Import a job application from a platform email
 * POST /api/platform-applications/import/:emailId
 */
router.post("/import/:emailId", importApplicationFromEmail);

/**
 * Batch import applications from multiple emails
 * POST /api/platform-applications/batch-import
 * Body: { limit?: number }
 */
router.post("/batch-import", batchImportApplications);

/**
 * Get suggested applications to import from emails
 * GET /api/platform-applications/suggestions?limit=10
 */
router.get("/suggestions", getImportSuggestions);

/**
 * Manually import an application from email with custom data
 * POST /api/platform-applications/manual-import/:emailId
 * Body: { title?, company?, location?, industry?, jobType?, platform? }
 */
router.post("/manual-import/:emailId", manualImportApplication);

/**
 * Detect platform applications from emails
 * POST /api/platform-applications/detect
 */
router.post("/detect", detectPlatformEmails);

// ============================================================================
// DUPLICATE DETECTION & MANAGEMENT ROUTES
// ============================================================================

/**
 * Find potential duplicates for a specific job
 * GET /api/platform-applications/duplicates/:jobId
 */
router.get("/duplicates/:jobId", findJobDuplicates);

/**
 * Mark a job as duplicate of another
 * POST /api/platform-applications/duplicates/mark
 * Body: { duplicateJobId, masterJobId, matchedFields?, confidenceScore? }
 */
router.post("/duplicates/mark", markJobAsDuplicate);

/**
 * Unmark a job as duplicate
 * POST /api/platform-applications/duplicates/unmark/:jobId
 */
router.post("/duplicates/unmark/:jobId", unmarkJobAsDuplicate);

/**
 * Get consolidated view of a job with all its duplicates
 * GET /api/platform-applications/consolidated/:jobId
 */
router.get("/consolidated/:jobId", getConsolidatedJob);

/**
 * Scan all user's jobs for potential duplicates
 * POST /api/platform-applications/scan-duplicates
 */
router.post("/scan-duplicates", scanForDuplicates);

export default router;
