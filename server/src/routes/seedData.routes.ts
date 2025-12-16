/**
 * Seed Data Routes
 *
 * Routes for accessing production seed data including templates,
 * interview questions, getting started guide, and legal documents
 */

import { Router } from 'express';
import {
  getInterviewQuestions,
  getGettingStartedGuide,
  getSkillsTaxonomy,
  getTermsOfService,
  getPrivacyPolicy,
  getReferenceData,
} from '../controllers/seedData.controller';

const router = Router();

// Interview questions bank
router.get('/interview-questions', getInterviewQuestions);

// Getting started guide
router.get('/getting-started', getGettingStartedGuide);

// Skills taxonomy for autocomplete
router.get('/skills-taxonomy', getSkillsTaxonomy);

// Reference data (industries, skills, job titles, etc.)
router.get('/reference-data', getReferenceData);

// Legal documents
router.get('/legal/terms-of-service', getTermsOfService);
router.get('/legal/privacy-policy', getPrivacyPolicy);

// Test endpoint for Sentry error tracking (UC-133)
router.get('/test-error', (_req, _res) => {
  throw new Error('Test Error - Backend Sentry Integration');
});

export default router;
