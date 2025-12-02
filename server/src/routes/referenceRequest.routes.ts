import { Router } from 'express';
import * as referenceRequestController from '../controllers/referenceRequest.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.post('/', authMiddleware, referenceRequestController.createReferenceRequest);
router.get('/', authMiddleware, referenceRequestController.listReferenceRequests);
router.get('/pending', authMiddleware, referenceRequestController.getPendingRequests);
router.get('/:id', authMiddleware, referenceRequestController.getReferenceRequest);
router.patch('/:id', authMiddleware, referenceRequestController.updateReferenceRequest);
router.post('/:id/complete', authMiddleware, referenceRequestController.completeReferenceRequest);
router.delete('/:id', authMiddleware, referenceRequestController.deleteReferenceRequest);

export default router;
