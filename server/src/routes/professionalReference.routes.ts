import { Router } from 'express';
import * as professionalReferenceController from '../controllers/professionalReference.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.post('/', authMiddleware, professionalReferenceController.createProfessionalReference);
router.get('/', authMiddleware, professionalReferenceController.listProfessionalReferences);
router.get('/available', authMiddleware, professionalReferenceController.getAvailableReferences);
router.get('/:id', authMiddleware, professionalReferenceController.getProfessionalReference);
router.patch('/:id', authMiddleware, professionalReferenceController.updateProfessionalReference);
router.delete('/:id', authMiddleware, professionalReferenceController.deleteProfessionalReference);
router.patch('/:id/availability', authMiddleware, professionalReferenceController.updateReferenceAvailability);

export default router;
