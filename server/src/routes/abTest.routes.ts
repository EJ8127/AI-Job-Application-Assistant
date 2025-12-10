import { Router } from 'express';
import * as abTestController from '../controllers/abTest.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// A/B Test CRUD
router.get('/', authMiddleware, abTestController.getABTests);
router.get('/:id', authMiddleware, abTestController.getABTest);
router.post('/', authMiddleware, abTestController.createABTest);
router.patch('/:id', authMiddleware, abTestController.updateABTest);
router.delete('/:id', authMiddleware, abTestController.deleteABTest);

// Get next variant for a test (weighted random)
router.get('/:testId/next-variant', authMiddleware, abTestController.getNextVariant);

// Declare winner
router.post('/:testId/variants/:variantId/declare-winner', authMiddleware, abTestController.declareWinner);

// Results management
router.post('/variants/:variantId/results', authMiddleware, abTestController.recordResult);
router.patch('/results/:resultId', authMiddleware, abTestController.updateResult);

export default router;
