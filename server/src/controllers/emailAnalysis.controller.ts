import { Request, Response } from "express";
import { sendErrorResponse } from "../utils/errorResponse";
import { AuthRequest } from "../middleware/auth.middleware";
import { processUnanalyzedEmails, suggestJobStatusUpdate, analyzeEmailWithAI } from "../services/emailAnalysisService";

export const analyzeEmails = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const processedCount = await processUnanalyzedEmails(userId);

    res.json({
      message: "Email analysis completed",
      processedCount,
    });
  } catch (error) {
    console.error("[Analyze Emails Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to analyze emails");
  }
};

export const getStatusSuggestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { emailId } = req.params;

    const suggestion = await suggestJobStatusUpdate(userId, emailId);

    res.json({ suggestion });
  } catch (error) {
    console.error("[Status Suggestion Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get status suggestion");
  }
};

/**
 * POST /api/gmail/emails/:emailId/ai-extract
 * Use AI to extract job data from an email when regex patterns fail
 */
export const extractJobDataWithAIController = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { emailId } = req.params;

    const result = await analyzeEmailWithAI(userId, emailId);

    if (!result.success) {
      res.status(400).json({
        success: false,
        error: result.error,
      });
      return;
    }

    res.json({
      success: true,
      extractedData: result.extractedData,
    });
  } catch (error) {
    console.error("[AI Extract Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to extract job data with AI");
  }
};
