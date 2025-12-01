import { Router } from 'express';
import * as relationshipMaintenanceController from '../controllers/relationshipMaintenance.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Relationship reminder routes
router.get('/reminders', authMiddleware, relationshipMaintenanceController.getRelationshipReminders);
router.post('/reminders', authMiddleware, relationshipMaintenanceController.createRelationshipReminder);
router.put('/reminders/:id/complete', authMiddleware, relationshipMaintenanceController.completeRelationshipReminder);
router.put('/reminders/:id/snooze', authMiddleware, relationshipMaintenanceController.snoozeRelationshipReminder);
router.delete('/reminders/:id', authMiddleware, relationshipMaintenanceController.deleteRelationshipReminder);

// Relationship health tracking
router.get('/health/:contactId', authMiddleware, relationshipMaintenanceController.getRelationshipHealthScore);

// Engagement history
router.get('/engagement/:contactId', authMiddleware, relationshipMaintenanceController.getEngagementHistory);

export default router;
