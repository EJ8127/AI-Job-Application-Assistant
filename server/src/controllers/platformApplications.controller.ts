/**
 * Platform Applications Controller
 * 
 * Handles API requests for multi-platform application tracking:
 * - Import applications from platform emails
 * - Detect and manage duplicates
 * - Get platform statistics
 * - Manage application consolidation
 */

import { Request, Response } from "express";
import {
  processEmailForApplicationImport,
  batchProcessPlatformEmails,
  getApplicationImportSuggestions,
  manuallyImportJobFromEmail,
  getUserPlatformApplicationStats,
} from "../services/platformApplicationService";
import {
  findPotentialDuplicates,
  markAsDuplicate,
  unmarkDuplicate,
  getConsolidatedJobView,
  scanAllJobsForDuplicates,
} from "../services/applicationDeduplicationService";
import { getUserPlatformStats } from "../services/platformDetectionService";

/**
 * POST /api/platform-applications/import/:emailId
 * Import a job application from a platform email
 */
export async function importApplicationFromEmail(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { emailId } = req.params;
    const userId = (req as any).user?.uid;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const result = await processEmailForApplicationImport(emailId, userId);

    res.status(200).json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error("[Import Application Error]", error);
    res.status(500).json({
      error: "Failed to import application",
      message: error.message,
    });
  }
}

/**
 * POST /api/platform-applications/batch-import
 * Batch import applications from platform emails
 */
export async function batchImportApplications(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user?.uid;
    const { limit = 20 } = req.body;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const result = await batchProcessPlatformEmails(userId, limit);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("[Batch Import Error]", error);
    res.status(500).json({
      error: "Failed to batch import applications",
      message: error.message,
    });
  }
}

/**
 * GET /api/platform-applications/suggestions
 * Get suggested applications to import
 */
export async function getImportSuggestions(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user?.uid;
    const limit = parseInt(req.query.limit as string) || 10;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const suggestions = await getApplicationImportSuggestions(userId, limit);

    res.status(200).json({
      success: true,
      suggestions,
      count: suggestions.length,
    });
  } catch (error: any) {
    console.error("[Get Suggestions Error]", error);
    res.status(500).json({
      error: "Failed to get import suggestions",
      message: error.message,
    });
  }
}

/**
 * POST /api/platform-applications/manual-import/:emailId
 * Manually import a job with overrides
 */
export async function manualImportApplication(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { emailId } = req.params;
    const userId = (req as any).user?.uid;
    const overrides = req.body;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const result = await manuallyImportJobFromEmail(
      emailId,
      userId,
      overrides
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("[Manual Import Error]", error);
    res.status(500).json({
      error: "Failed to manually import application",
      message: error.message,
    });
  }
}

/**
 * GET /api/platform-applications/stats
 * Get platform application statistics
 */
export async function getPlatformStats(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user?.uid;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const [applicationStats, platformStats] = await Promise.all([
      getUserPlatformApplicationStats(userId),
      getUserPlatformStats(userId),
    ]);

    res.status(200).json({
      success: true,
      applications: applicationStats,
      emailDetections: platformStats,
    });
  } catch (error: any) {
    console.error("[Get Platform Stats Error]", error);
    res.status(500).json({
      error: "Failed to get platform statistics",
      message: error.message,
    });
  }
}

// ============================================================================
// DUPLICATE DETECTION & MANAGEMENT
// ============================================================================

/**
 * GET /api/platform-applications/duplicates/:jobId
 * Find potential duplicates for a job
 */
export async function findJobDuplicates(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { jobId } = req.params;
    const userId = (req as any).user?.uid;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const duplicates = await findPotentialDuplicates(jobId, userId);

    res.status(200).json({
      success: true,
      duplicates,
      count: duplicates.length,
    });
  } catch (error: any) {
    console.error("[Find Duplicates Error]", error);
    res.status(500).json({
      error: "Failed to find duplicates",
      message: error.message,
    });
  }
}

/**
 * POST /api/platform-applications/duplicates/mark
 * Mark a job as duplicate
 */
export async function markJobAsDuplicate(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { duplicateJobId, masterJobId, matchedFields, confidenceScore } =
      req.body;

    if (!duplicateJobId || !masterJobId) {
      res.status(400).json({
        error: "Missing required fields: duplicateJobId, masterJobId",
      });
      return;
    }

    await markAsDuplicate(
      duplicateJobId,
      masterJobId,
      matchedFields,
      confidenceScore,
      "manual"
    );

    res.status(200).json({
      success: true,
      message: "Job marked as duplicate",
    });
  } catch (error: any) {
    console.error("[Mark Duplicate Error]", error);
    res.status(500).json({
      error: "Failed to mark as duplicate",
      message: error.message,
    });
  }
}

/**
 * POST /api/platform-applications/duplicates/unmark/:jobId
 * Unmark a job as duplicate
 */
export async function unmarkJobAsDuplicate(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { jobId } = req.params;

    await unmarkDuplicate(jobId);

    res.status(200).json({
      success: true,
      message: "Job unmarked as duplicate",
    });
  } catch (error: any) {
    console.error("[Unmark Duplicate Error]", error);
    res.status(500).json({
      error: "Failed to unmark duplicate",
      message: error.message,
    });
  }
}

/**
 * GET /api/platform-applications/consolidated/:jobId
 * Get consolidated view of a job with all duplicates
 */
export async function getConsolidatedJob(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { jobId } = req.params;

    const consolidatedView = await getConsolidatedJobView(jobId);

    res.status(200).json({
      success: true,
      ...consolidatedView,
    });
  } catch (error: any) {
    console.error("[Get Consolidated Job Error]", error);
    res.status(500).json({
      error: "Failed to get consolidated job view",
      message: error.message,
    });
  }
}

/**
 * POST /api/platform-applications/scan-duplicates
 * Scan all user's jobs for potential duplicates
 */
export async function scanForDuplicates(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user?.uid;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const result = await scanAllJobsForDuplicates(userId);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("[Scan Duplicates Error]", error);
    res.status(500).json({
      error: "Failed to scan for duplicates",
      message: error.message,
    });
  }
}
