// controllers/salaryNegotiation.controller.ts

import { Request, Response } from 'express';
import { sendErrorResponse } from '../utils/errorResponse';
import { aiService } from '../services/aiService';
import { AuthRequest } from '../middleware/auth.middleware';
import { CompensationEvaluationInput, CounterOfferInput, NegotiationPointsInput, OfferComparisonInput, SalaryResearchInput } from '../types/ai.types';


/**
 * Research market salary data for a role
 * POST /api/salary-negotiation/market-research
 */
export const researchMarketSalary = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const {
      roleTitle,
      location,
      yearsOfExperience,
      companySize,
      industry,
      skills,
    } = req.body as SalaryResearchInput;

    // Validation
    if (!roleTitle || !roleTitle.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Role title is required',
        [{ field: 'roleTitle', message: 'Role title is required' }]
      );
      return;
    }

    if (!location || !location.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Location is required',
        [{ field: 'location', message: 'Location is required' }]
      );
      return;
    }

    if (
      yearsOfExperience === undefined ||
      yearsOfExperience === null ||
      yearsOfExperience < 0
    ) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Years of experience is required',
        [{ field: 'yearsOfExperience', message: 'Valid years of experience is required' }]
      );
      return;
    }

    console.log(`[Salary Research] Researching: ${roleTitle} in ${location}`);

    const marketData = await aiService.researchMarketSalary({
      roleTitle,
      location,
      yearsOfExperience,
      companySize,
      industry,
      skills,
    });

    res.status(200).json({
      success: true,
      data: marketData,
    });
  } catch (error: any) {
    console.error('[Research Market Salary Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to research market salary data'
    );
  }
};

/**
 * Generate negotiation talking points and scripts
 * POST /api/salary-negotiation/talking-points
 */
export const generateNegotiationPoints = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const {
      roleTitle,
      companyName,
      yearsOfExperience,
      keyAchievements,
      technicalSkills,
      targetSalary,
      currentOffer,
      marketData,
    } = req.body as NegotiationPointsInput;

    // Validation
    if (!roleTitle || !roleTitle.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Role title is required',
        [{ field: 'roleTitle', message: 'Role title is required' }]
      );
      return;
    }

    if (!companyName || !companyName.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Company name is required',
        [{ field: 'companyName', message: 'Company name is required' }]
      );
      return;
    }

    if (
      yearsOfExperience === undefined ||
      yearsOfExperience === null ||
      yearsOfExperience < 0
    ) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Years of experience is required',
        [{ field: 'yearsOfExperience', message: 'Valid years of experience is required' }]
      );
      return;
    }

    if (!keyAchievements || keyAchievements.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one key achievement is required',
        [{ field: 'keyAchievements', message: 'Key achievements are required' }]
      );
      return;
    }

    if (!technicalSkills || technicalSkills.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one technical skill is required',
        [{ field: 'technicalSkills', message: 'Technical skills are required' }]
      );
      return;
    }

    console.log(`[Negotiation Points] Generating for: ${roleTitle} at ${companyName}`);

    const talkingPoints = await aiService.generateNegotiationPoints({
      roleTitle,
      companyName,
      yearsOfExperience,
      keyAchievements,
      technicalSkills,
      targetSalary,
      currentOffer,
      marketData,
    });

    res.status(200).json({
      success: true,
      data: talkingPoints,
    });
  } catch (error: any) {
    console.error('[Generate Negotiation Points Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to generate negotiation points'
    );
  }
};

/**
 * Evaluate and compare compensation offers
 * POST /api/salary-negotiation/evaluate-offers
 */
export const evaluateCompensation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const { offers, priorities } = req.body as CompensationEvaluationInput;

    // Validation
    if (!offers || offers.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one offer is required',
        [{ field: 'offers', message: 'Offers are required' }]
      );
      return;
    }

    // Validate each offer has required fields
    for (let i = 0; i < offers.length; i++) {
      const offer = offers[i];
      if (!offer.company || !offer.company.trim()) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Company name is required for offer ${i + 1}`,
          [{ field: `offers[${i}].company`, message: 'Company name is required' }]
        );
        return;
      }
      if (!offer.baseSalary || offer.baseSalary <= 0) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Valid base salary is required for offer ${i + 1}`,
          [{ field: `offers[${i}].baseSalary`, message: 'Base salary is required' }]
        );
        return;
      }
    }

    console.log(`[Compensation Evaluation] Evaluating ${offers.length} offers`);

    const evaluation = await aiService.evaluateCompensation({
      offers,
      priorities,
    });

    res.status(200).json({
      success: true,
      data: evaluation,
    });
  } catch (error: any) {
    console.error('[Evaluate Compensation Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to evaluate compensation offers'
    );
  }
};

/**
 * Generate counteroffer strategy
 * POST /api/salary-negotiation/counter-offer
 */
export const generateCounterOffer = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const {
      currentOffer,
      targetSalary,
      marketData,
      justification,
    } = req.body as CounterOfferInput;

    // Validation
    if (!currentOffer || !currentOffer.baseSalary) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Current offer with base salary is required',
        [{ field: 'currentOffer', message: 'Current offer is required' }]
      );
      return;
    }

    if (!targetSalary || targetSalary <= 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Target salary is required',
        [{ field: 'targetSalary', message: 'Valid target salary is required' }]
      );
      return;
    }

    if (!marketData) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Market data is required',
        [{ field: 'marketData', message: 'Market data is required for counteroffer' }]
      );
      return;
    }

    if (!justification || justification.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one justification point is required',
        [{ field: 'justification', message: 'Justification points are required' }]
      );
      return;
    }

    console.log(`[Counter Offer] Generating strategy for target: $${targetSalary.toLocaleString()}`);

    const strategy = await aiService.generateCounterOffer({
      currentOffer,
      targetSalary,
      marketData,
      justification,
    });

    res.status(200).json({
      success: true,
      data: strategy,
    });
  } catch (error: any) {
    console.error('[Generate Counter Offer Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to generate counteroffer strategy'
    );
  }
};

/**
 * Compare multiple job offers with comprehensive analysis
 * POST /api/salary-negotiation/compare-offers
 */
export const compareOffersController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const { offers } = req.body as OfferComparisonInput;

    // Validation
    if (!offers || offers.length < 2) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least 2 offers are required for comparison',
        [{ field: 'offers', message: 'At least 2 offers required' }]
      );
      return;
    }

    // Validate each offer has required fields
    for (let i = 0; i < offers.length; i++) {
      const offer = offers[i];
      if (!offer.company || !offer.company.trim()) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Company name is required for offer ${i + 1}`,
          [{ field: `offers[${i}].company`, message: 'Company name is required' }]
        );
        return;
      }
      if (!offer.baseSalary || offer.baseSalary <= 0) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Valid base salary is required for offer ${i + 1}`,
          [{ field: `offers[${i}].baseSalary`, message: 'Base salary is required' }]
        );
        return;
      }
      if (!offer.location || !offer.location.city || !offer.location.state) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Location (city and state) is required for offer ${i + 1}`,
          [{ field: `offers[${i}].location`, message: 'Location is required' }]
        );
        return;
      }
      if (!offer.remotePolicy) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Remote policy is required for offer ${i + 1}`,
          [{ field: `offers[${i}].remotePolicy`, message: 'Remote policy is required' }]
        );
        return;
      }
    }

    console.log(`[Compare Offers] Comparing ${offers.length} offers`);

    const comparison = await aiService.compareOffers({
      offers,
    });

    res.status(200).json({
      success: true,
      data: comparison,
    });
  } catch (error: any) {
    console.error('[Compare Offers Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to compare offers'
    );
  }
};