import { Router } from 'express';
import * as resumeController from '../controllers/resume.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.get('/', authMiddleware, resumeController.getResumesByAuthUser);
router.post('/', authMiddleware, resumeController.createResume);
router.get('/:id', authMiddleware, resumeController.getResumeById);
router.patch('/:id', authMiddleware, resumeController.updateResume);
router.delete('/:id', authMiddleware, resumeController.deleteResume);
router.patch('/:id/set-default', authMiddleware, resumeController.setDefaultResume);

router.get('/:id/versions', authMiddleware, resumeController.getResumeVersions);
router.get('/:id/versions/:versionId', authMiddleware, resumeController.getResumeVersion);
router.post('/:id/versions', authMiddleware, resumeController.saveResumeVersion);
router.post('/:id/versions/:versionId/restore', authMiddleware, resumeController.restoreResumeVersion);

router.patch('/:id/archive', authMiddleware, resumeController.archiveResume);
router.patch('/:id/unarchive', authMiddleware, resumeController.unarchiveResume);

router.get('/stats/performance', authMiddleware, resumeController.getResumePerformanceStats);
router.get('/stats/insights', authMiddleware, resumeController.getDocumentPerformanceInsights);

export default router;
