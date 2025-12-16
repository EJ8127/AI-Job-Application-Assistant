/**
 * Seed Data API Client
 *
 * API functions for accessing production seed data including:
 * - Interview questions bank
 * - Getting started guide
 * - Skills taxonomy
 * - Legal documents (Terms of Service, Privacy Policy)
 *
 * Part of UC-140: Production Data Seeding and Initial Content
 */

import { apiClient } from './api';

const SEED_DATA_BASE = '/seed-data';

/**
 * Interview Questions Types
 */
export interface InterviewQuestion {
  question: string;
  category: string;
  tips: string;
}

export interface InterviewQuestionsBank {
  behavioral: InterviewQuestion[];
  technical: InterviewQuestion[];
  systemDesign: InterviewQuestion[];
  situational: InterviewQuestion[];
}

/**
 * Getting Started Guide Types
 */
export interface GuideSection {
  title: string;
  content: string;
  order: number;
}

export interface FAQ {
  question: string;
  answer: string;
}

export interface GettingStartedGuide {
  title: string;
  sections: GuideSection[];
  tips: string[];
  faqs: FAQ[];
}

/**
 * Skills Taxonomy Types
 */
export interface SkillsTaxonomy {
  skills: string[];
  industries: string[];
  jobTitles: string[];
  careerLevels: string[];
  workTypes: string[];
  workLocations: string[];
}

/**
 * Legal Document Types
 */
export interface LegalDocument {
  content: string;
  lastUpdated: string;
}

/**
 * Get interview questions bank
 */
export const getInterviewQuestions = async (): Promise<InterviewQuestionsBank> => {
  return apiClient.fetch<InterviewQuestionsBank>(`${SEED_DATA_BASE}/interview-questions`);
};

/**
 * Get getting started guide
 */
export const getGettingStartedGuide = async (): Promise<GettingStartedGuide> => {
  return apiClient.fetch<GettingStartedGuide>(`${SEED_DATA_BASE}/getting-started`);
};

/**
 * Get skills taxonomy for autocomplete
 */
export const getSkillsTaxonomy = async (): Promise<SkillsTaxonomy> => {
  return apiClient.fetch<SkillsTaxonomy>(`${SEED_DATA_BASE}/skills-taxonomy`);
};

/**
 * Get reference data (alias for skills taxonomy)
 */
export const getReferenceData = async (): Promise<SkillsTaxonomy> => {
  return apiClient.fetch<SkillsTaxonomy>(`${SEED_DATA_BASE}/reference-data`);
};

/**
 * Get terms of service
 */
export const getTermsOfService = async (): Promise<LegalDocument> => {
  return apiClient.fetch<LegalDocument>(`${SEED_DATA_BASE}/legal/terms-of-service`);
};

/**
 * Get privacy policy
 */
export const getPrivacyPolicy = async (): Promise<LegalDocument> => {
  return apiClient.fetch<LegalDocument>(`${SEED_DATA_BASE}/legal/privacy-policy`);
};
