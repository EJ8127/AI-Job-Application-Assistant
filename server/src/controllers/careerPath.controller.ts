// controllers/careerPath.controller.ts

import { Request, Response } from 'express';
import { sendErrorResponse } from '../utils/errorResponse';
import { careerPathService } from '../services/careerPathService';
import { AuthRequest } from '../middleware/auth.middleware';
import { CareerPathSimulationInput } from '../types/careerPath.types';

/**
 * Generate career path simulation
 * POST /api/career-path/simulate
 * Query params: ?refresh=true to force new simulation
 */
export const generateCareerPathSimulation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'User not authenticated');
      return;
    }

    const input = req.body as CareerPathSimulationInput;
    const forceRefresh = req.query.refresh === 'true';

    // Validate required fields
    if (!input.currentRole || !input.currentRole.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Current role is required',
        [{ field: 'currentRole', message: 'Current role is required' }]
      );
      return;
    }

    if (!input.currentSalary || input.currentSalary <= 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Valid current salary is required',
        [{ field: 'currentSalary', message: 'Current salary must be greater than 0' }]
      );
      return;
    }

    if (input.yearsOfExperience === undefined || input.yearsOfExperience === null || input.yearsOfExperience < 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Valid years of experience is required',
        [{ field: 'yearsOfExperience', message: 'Years of experience must be 0 or greater' }]
      );
      return;
    }

    if (!input.industry || !input.industry.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Industry is required',
        [{ field: 'industry', message: 'Industry is required' }]
      );
      return;
    }

    if (!input.location || !input.location.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Location is required',
        [{ field: 'location', message: 'Location is required' }]
      );
      return;
    }

    if (!input.successCriteria) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Success criteria is required',
        [{ field: 'successCriteria', message: 'Success criteria is required' }]
      );
      return;
    }

    // Validate success criteria values (1-10)
    const criteriaFields = ['workLifeBalance', 'learningOpportunities', 'impact', 'salaryGrowth', 'titleProgression'];
    for (const field of criteriaFields) {
      const value = (input.successCriteria as any)[field];
      if (value === undefined || value < 1 || value > 10) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Success criteria ${field} must be between 1 and 10`,
          [{ field: `successCriteria.${field}`, message: `${field} must be between 1 and 10` }]
        );
        return;
      }
    }

    console.log(`[Career Path] Generating simulation for ${userId} (refresh: ${forceRefresh})`);

    const result = await careerPathService.generateSimulation(userId, input, forceRefresh);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    console.error('[Career Path Controller] Error generating simulation:', error);
    sendErrorResponse(
      res,
      500,
      'SIMULATION_ERROR',
      'Failed to generate career path simulation',
      error.message
    );
  }
};

/**
 * Get simulation history
 * GET /api/career-path/history
 * Query params: ?limit=10
 */
export const getSimulationHistory = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'User not authenticated');
      return;
    }

    const limit = parseInt(req.query.limit as string) || 10;

    // Validate limit
    if (limit < 1 || limit > 100) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Limit must be between 1 and 100',
        [{ field: 'limit', message: 'Limit must be between 1 and 100' }]
      );
      return;
    }

    const history = await careerPathService.getSimulationHistory(userId, limit);

    res.status(200).json({
      success: true,
      data: { history }
    });
  } catch (error: any) {
    console.error('[Career Path Controller] Error fetching history:', error);
    sendErrorResponse(
      res,
      500,
      'FETCH_ERROR',
      'Failed to fetch simulation history',
      error.message
    );
  }
};

/**
 * Get specific simulation
 * GET /api/career-path/:simulationId
 */
export const getSimulation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'User not authenticated');
      return;
    }

    const { simulationId } = req.params;

    if (!simulationId) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Simulation ID is required',
        [{ field: 'simulationId', message: 'Simulation ID is required' }]
      );
      return;
    }

    const simulation = await careerPathService.getSimulation(simulationId, userId);

    if (!simulation) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Simulation not found');
      return;
    }

    res.status(200).json({
      success: true,
      data: simulation
    });
  } catch (error: any) {
    console.error('[Career Path Controller] Error fetching simulation:', error);
    sendErrorResponse(
      res,
      500,
      'FETCH_ERROR',
      'Failed to fetch simulation',
      error.message
    );
  }
};
