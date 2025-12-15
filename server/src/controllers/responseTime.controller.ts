import { Response } from "express";
import { sendErrorResponse } from "../utils/errorResponse";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  calculateUserAverageResponseTime,
  getResponseTimeStats,
  getResponseTimeTrends,
  calculateDaysSinceSubmission,
  updateResponseDate,
  getApplicationsExceedingAverage,
} from "../services/responseTime.service";

/**
 * GET /api/response-time/stats
 * Get comprehensive response time statistics for the authenticated user
 */
export const getStats = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const stats = await getResponseTimeStats(userId);
    res.json(stats);
  } catch (error) {
    console.error("[Response Time Controller] Error getting stats:", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch response time statistics"
    );
  }
};

/**
 * GET /api/response-time/trends?timeframe=30d
 * Get response time trends over time
 */
export const getTrends = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const timeframe = (req.query.timeframe as string) || "30d";
    const trends = await getResponseTimeTrends(userId, timeframe);
    res.json(trends);
  } catch (error) {
    console.error("[Response Time Controller] Error getting trends:", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch response time trends"
    );
  }
};

/**
 * GET /api/response-time/pending-exceeding-average
 * Get applications that have exceeded the user's average response time
 */
export const getPendingExceedingAverage = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const exceeding = await getApplicationsExceedingAverage(userId);
    res.json(exceeding);
  } catch (error) {
    console.error(
      "[Response Time Controller] Error getting exceeding applications:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch applications exceeding average"
    );
  }
};

/**
 * POST /api/response-time/manual-entry/:jobId
 * Manually enter response date for a job
 */
export const manualEntry = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { jobId } = req.params;
    const { responseDate } = req.body;

    if (!responseDate) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "responseDate is required"
      );
      return;
    }

    // Verify job belongs to user
    const { prisma } = await import("../db");
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
      select: { userId: true },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to update this job"
      );
      return;
    }

    const date = new Date(responseDate);
    if (isNaN(date.getTime())) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Invalid date format"
      );
      return;
    }

    await updateResponseDate(jobId, date);
    res.json({ success: true, message: "Response date updated" });
  } catch (error) {
    console.error(
      "[Response Time Controller] Error updating response date:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update response date"
    );
  }
};

/**
 * GET /api/response-time/days-since/:jobId
 * Get days since submission for a specific job
 */
export const getDaysSince = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { jobId } = req.params;

    // Verify job belongs to user
    const { prisma } = await import("../db");
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
      select: { userId: true },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    const daysSince = await calculateDaysSinceSubmission(jobId);
    res.json({ jobId, daysSince });
  } catch (error) {
    console.error(
      "[Response Time Controller] Error getting days since:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to calculate days since submission"
    );
  }
};

