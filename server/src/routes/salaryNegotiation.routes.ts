// routes/salaryNegotiation.routes.ts

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { compareOffersController, evaluateCompensation, generateCounterOffer, generateNegotiationPoints, researchMarketSalary } from '../controllers/salaryNegotiation.controller';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/salary-negotiation/market-research
 * Research market salary data for a specific role and location
 */
router.post('/market-research', researchMarketSalary);

/**
 * POST /api/salary-negotiation/talking-points
 * Generate negotiation talking points and scripts
 */
router.post('/talking-points', generateNegotiationPoints);

/**
 * POST /api/salary-negotiation/evaluate-offers
 * Evaluate and compare multiple compensation offers
 */
router.post('/evaluate-offers', evaluateCompensation);

/**
 * POST /api/salary-negotiation/counter-offer
 * Generate counteroffer strategy and script
 */
router.post('/counter-offer', generateCounterOffer);

/**
 * POST /api/salary-negotiation/compare-offers
 * Compare multiple job offers with comprehensive analysis
 */
router.post('/compare-offers', compareOffersController);

export default router;