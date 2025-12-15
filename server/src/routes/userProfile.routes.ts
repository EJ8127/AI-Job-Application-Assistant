import { Router } from 'express';
import * as userProfileController from '../controllers/userProfile.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { CachePresets } from '../middleware/cache/cache.middleware';

const router = Router();

router.post('/', authMiddleware, userProfileController.createUserProfile);
router.get('/:userId', authMiddleware, CachePresets.medium, userProfileController.getUserProfile);
router.patch('/:userId', authMiddleware, userProfileController.updateUserProfile);
router.delete('/:userId', authMiddleware, userProfileController.deleteUserProfile);

export default router;