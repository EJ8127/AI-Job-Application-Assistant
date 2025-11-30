import { Router } from 'express';
import * as informationalInterviewController from '../controllers/informationalInterview.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.post('/', authMiddleware, informationalInterviewController.createInformationalInterview);
router.get('/', authMiddleware, informationalInterviewController.listInformationalInterviews);
router.get('/:id', authMiddleware, informationalInterviewController.getInformationalInterview);
router.patch('/:id', authMiddleware, informationalInterviewController.updateInformationalInterview);
router.delete('/:id', authMiddleware, informationalInterviewController.deleteInformationalInterview);

export default router;

