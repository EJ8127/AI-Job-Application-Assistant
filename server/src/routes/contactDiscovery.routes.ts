import { Router } from 'express';
import * as contactDiscoveryController from '../controllers/contactDiscovery.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Get suggested contacts based on user's profile and activities
router.get('/suggestions', authMiddleware, contactDiscoveryController.getSuggestedContacts);

// Get connection path to a specific contact
router.get('/connection-path/:contactId', authMiddleware, contactDiscoveryController.getConnectionPath);

// Initiate outreach to a discovered contact
router.post('/initiate-outreach/:contactId', authMiddleware, contactDiscoveryController.initiateOutreach);

// Track discovery success metrics
router.post('/track-success', authMiddleware, contactDiscoveryController.trackDiscoverySuccess);

// Generate AI outreach message
router.post('/generate-message', authMiddleware, contactDiscoveryController.generateOutreachMessage);

export default router;
