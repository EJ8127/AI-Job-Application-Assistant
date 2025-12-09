// routes/blsBenchmarks.routes.ts

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  getBenchmarksForJob,
  lookupBenchmarks,
} from '../controllers/blsBenchmarks.controller';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/bls-benchmarks/job/:jobId - Get benchmarks for a specific job
router.get('/job/:jobId', getBenchmarksForJob);

// POST /api/bls-benchmarks/lookup - Manual lookup by job title and location
router.post('/lookup', lookupBenchmarks);

export default router;
