import express from 'express';
import * as scheduledApplicationController from '../controllers/scheduledApplication.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Scheduled Applications
router.post('/scheduled-applications', scheduledApplicationController.scheduleApplication);
router.get('/scheduled-applications', scheduledApplicationController.getScheduledApplications);
router.get('/scheduled-applications/:id', scheduledApplicationController.getScheduledApplication);
router.patch('/scheduled-applications/:id', scheduledApplicationController.updateScheduledApplication);
router.delete('/scheduled-applications/:id', scheduledApplicationController.cancelScheduledApplication);
router.post('/scheduled-applications/:id/submit', scheduledApplicationController.submitScheduledApplicationNow);
router.post('/scheduled-applications/check-quality', scheduledApplicationController.checkCanSubmit);

// Calendar
router.get('/calendar/events', scheduledApplicationController.getCalendarEvents);

// Best Practices
router.get('/application-timing/best-practices', scheduledApplicationController.getApplicationTimingBestPractices);

export default router;
