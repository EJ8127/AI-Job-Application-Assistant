/**
 * Platform Applications Controller
 * 
 * Handles API requests for multi-platform application tracking:
 * - Import applications from platform emails
 * - Detect and manage duplicates
 * - Get platform statistics
 * - Manage application consolidation
 */

import { Response } from "express";
import {
  processEmailForApplicationImport,
  batchProcessPlatformEmails,
  getApplicationImportSuggestions,
  manuallyImportJobFromEmail,
  getUserPlatformApplicationStats,
  createManualApplication,
  getApplicationsForExport,
  identifyApplicationGaps,
  getApplicationsByPlatform,
} from "../services/platformApplicationService";
import {
  findPotentialDuplicates,
  markAsDuplicate,
  unmarkDuplicate,
  getConsolidatedJobView,
  scanAllJobsForDuplicates,
} from "../services/applicationDeduplicationService";
import { batchProcessEmailsForPlatformDetection } from "../services/platformDetectionService";
import { AuthRequest } from "../middleware/auth.middleware";

/**
 * POST /api/platform-applications/import/:emailId
 * Import a job application from a platform email
 */
export async function importApplicationFromEmail(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const { emailId } = req.params;
    const userId = req.userId;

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
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;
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
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;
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
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const { emailId } = req.params;
    const userId = req.userId;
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
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const stats = await getUserPlatformApplicationStats(userId);

    res.status(200).json({
      success: true,
      stats,
    });
  } catch (error: any) {
    console.error("[Get Platform Stats Error]", error);
    res.status(500).json({
      error: "Failed to get platform statistics",
      message: error.message,
    });
  }
}

/**
 * POST /api/platform-applications/detect
 * Scan emails for platform application detection
 */
export async function detectPlatformEmails(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const result = await batchProcessEmailsForPlatformDetection(userId);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("[Detect Platform Emails Error]", error);
    res.status(500).json({
      error: "Failed to detect platform emails",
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
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const { jobId } = req.params;
    const userId = req.userId;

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
  req: AuthRequest,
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
  req: AuthRequest,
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
  req: AuthRequest,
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
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;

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

// ============================================================================
// MANUAL ENTRY & EXPORT
// ============================================================================

/**
 * POST /api/platform-applications/create
 * Create a job application manually (without email)
 */
export async function createApplication(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const { title, company, location, industry, jobType, platform, postingUrl, applicationDate, description, personalNotes } = req.body;

    if (!title || !company || !platform) {
      res.status(400).json({
        error: "Missing required fields: title, company, platform",
      });
      return;
    }

    const result = await createManualApplication(userId, {
      title,
      company,
      location,
      industry,
      jobType,
      platform,
      postingUrl,
      applicationDate: applicationDate ? new Date(applicationDate) : undefined,
      description,
      personalNotes,
    });

    res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("[Create Application Error]", error);
    res.status(500).json({
      error: "Failed to create application",
      message: error.message,
    });
  }
}

/**
 * GET /api/platform-applications/export
 * Export all applications as JSON or CSV
 */
export async function exportApplications(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;
    const format = (req.query.format as string) || "json";

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const data = await getApplicationsForExport(userId);

    if (format === "csv") {
      // Generate CSV
      const headers = [
        "ID",
        "Title",
        "Company",
        "Location",
        "Platform",
        "Status",
        "Application Date",
        "Industry",
        "Job Type",
        "Posting URL",
        "Is Duplicate",
        "Created At",
      ];

      const rows = data.applications.map((app) => [
        app.id,
        `"${app.title.replace(/"/g, '""')}"`,
        `"${app.company.replace(/"/g, '""')}"`,
        app.location ? `"${app.location.replace(/"/g, '""')}"` : "",
        app.platform || "",
        app.status || "",
        app.applicationDate ? app.applicationDate.toISOString().split("T")[0] : "",
        app.industry,
        app.jobType,
        app.postingUrl || "",
        app.isDuplicate ? "Yes" : "No",
        app.createdAt ? app.createdAt.toISOString() : "",
      ]);

      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="applications-export-${new Date().toISOString().split("T")[0]}.csv"`
      );
      res.send(csv);
    } else {
      res.status(200).json({
        success: true,
        ...data,
      });
    }
  } catch (error: any) {
    console.error("[Export Applications Error]", error);
    res.status(500).json({
      error: "Failed to export applications",
      message: error.message,
    });
  }
}

/**
 * GET /api/platform-applications/gaps
 * Identify gaps in application history
 */
export async function getApplicationGaps(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const gaps = await identifyApplicationGaps(userId);

    res.status(200).json({
      success: true,
      ...gaps,
    });
  } catch (error: any) {
    console.error("[Get Application Gaps Error]", error);
    res.status(500).json({
      error: "Failed to get application gaps",
      message: error.message,
    });
  }
}

/**
 * GET /api/platform-applications/by-platform
 * Get applications grouped by platform with status breakdown
 */
export async function getByPlatform(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const data = await getApplicationsByPlatform(userId);

    res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error: any) {
    console.error("[Get By Platform Error]", error);
    res.status(500).json({
      error: "Failed to get applications by platform",
      message: error.message,
    });
  }
}
