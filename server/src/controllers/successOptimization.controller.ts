import { Response } from "express";
import { sendErrorResponse } from "../utils/errorResponse";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  calculateSuccessMetrics,
  analyzeMaterialPerformance,
  analyzeApplicationApproach,
  analyzeOptimalTiming,
  analyzeRoleTypePerformance,
  generateRecommendations,
  getTrends as getTrendsService,
} from "../services/successOptimization.service";

/**
 * GET /api/success-optimization/dashboard
 * Get complete dashboard data with all metrics and analyses
 */
export const getDashboard = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const timeframe = (req.query.timeframe as string) || "30d";

    const [
      metrics,
      materialPerformance,
      approachAnalysis,
      timingAnalysis,
      roleAnalysis,
      recommendations,
      trends,
    ] = await Promise.all([
      calculateSuccessMetrics(userId),
      analyzeMaterialPerformance(userId),
      analyzeApplicationApproach(userId),
      analyzeOptimalTiming(userId),
      analyzeRoleTypePerformance(userId),
      generateRecommendations(userId),
      getTrendsService(userId, timeframe),
    ]);

    res.json({
      metrics,
      materialPerformance,
      approachAnalysis,
      timingAnalysis,
      roleAnalysis,
      recommendations,
      trends,
    });
  } catch (error) {
    console.error(
      "[Success Optimization Controller] Error getting dashboard:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch dashboard data"
    );
  }
};

/**
 * GET /api/success-optimization/metrics
 * Get key success metrics only
 */
export const getMetrics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const metrics = await calculateSuccessMetrics(userId);
    res.json(metrics);
  } catch (error) {
    console.error(
      "[Success Optimization Controller] Error getting metrics:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch success metrics"
    );
  }
};

/**
 * GET /api/success-optimization/material-performance
 * Get resume/cover letter version performance analysis
 */
export const getMaterialPerformance = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const performance = await analyzeMaterialPerformance(userId);
    res.json(performance);
  } catch (error) {
    console.error(
      "[Success Optimization Controller] Error getting material performance:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch material performance"
    );
  }
};

/**
 * GET /api/success-optimization/timing-analysis
 * Get optimal timing patterns analysis
 */
export const getTimingAnalysis = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const timing = await analyzeOptimalTiming(userId);
    res.json(timing);
  } catch (error) {
    console.error(
      "[Success Optimization Controller] Error getting timing analysis:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch timing analysis"
    );
  }
};

/**
 * GET /api/success-optimization/recommendations
 * Get actionable recommendations
 */
export const getRecommendations = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const recommendations = await generateRecommendations(userId);
    res.json(recommendations);
  } catch (error) {
    console.error(
      "[Success Optimization Controller] Error getting recommendations:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch recommendations"
    );
  }
};

/**
 * GET /api/success-optimization/trends?timeframe=30d
 * Get historical trends
 */
export const getTrends = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const timeframe = (req.query.timeframe as string) || "30d";
    const trends = await getTrendsService(userId, timeframe);
    res.json(trends);
  } catch (error) {
    console.error(
      "[Success Optimization Controller] Error getting trends:",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch trends"
    );
  }
};

