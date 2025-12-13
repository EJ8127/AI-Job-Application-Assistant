// routes/careerPath.routes.ts

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  generateCareerPathSimulation,
  getSimulationHistory,
  getSimulation
} from '../controllers/careerPath.controller';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/career-path/simulate
 * Generate career path simulation
 * Query params: ?refresh=true to force new simulation
 */
router.post('/simulate', generateCareerPathSimulation);

/**
 * GET /api/career-path/history
 * Get user's simulation history
 * Query params: ?limit=10
 */
router.get('/history', getSimulationHistory);

/**
 * GET /api/career-path/:simulationId
 * Get specific simulation by ID
 */
router.get('/:simulationId', getSimulation);

export default router;
