/**
 * Seed Data Controller
 *
 * Serves production seed data including templates, guides, and reference data
 * Part of UC-140: Production Data Seeding and Initial Content
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { sendErrorResponse } from '../utils/errorResponse';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Get interview questions bank
 */
export const getInterviewQuestions = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const filePath = path.join(__dirname, '../../data/interview-questions.json');

    if (!fs.existsSync(filePath)) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Interview questions not found');
      return;
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const questions = JSON.parse(data);

    res.status(200).json(questions);
  } catch (error) {
    console.error('Error fetching interview questions:', error);
    sendErrorResponse(res, 500, 'SERVER_ERROR', 'Failed to fetch interview questions');
  }
};

/**
 * Get getting started guide
 */
export const getGettingStartedGuide = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const filePath = path.join(__dirname, '../../data/getting-started.json');

    if (!fs.existsSync(filePath)) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Getting started guide not found');
      return;
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const guide = JSON.parse(data);

    res.status(200).json(guide);
  } catch (error) {
    console.error('Error fetching getting started guide:', error);
    sendErrorResponse(res, 500, 'SERVER_ERROR', 'Failed to fetch getting started guide');
  }
};

/**
 * Get skills taxonomy for autocomplete
 */
export const getSkillsTaxonomy = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const filePath = path.join(__dirname, '../../data/skills-taxonomy.json');

    if (!fs.existsSync(filePath)) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Skills taxonomy not found');
      return;
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const taxonomy = JSON.parse(data);

    res.status(200).json(taxonomy);
  } catch (error) {
    console.error('Error fetching skills taxonomy:', error);
    sendErrorResponse(res, 500, 'SERVER_ERROR', 'Failed to fetch skills taxonomy');
  }
};

/**
 * Get terms of service
 */
export const getTermsOfService = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const filePath = path.join(__dirname, '../../data/legal/terms-of-service.md');

    if (!fs.existsSync(filePath)) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Terms of service not found');
      return;
    }

    const content = fs.readFileSync(filePath, 'utf8');

    res.status(200).json({
      content,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching terms of service:', error);
    sendErrorResponse(res, 500, 'SERVER_ERROR', 'Failed to fetch terms of service');
  }
};

/**
 * Get privacy policy
 */
export const getPrivacyPolicy = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const filePath = path.join(__dirname, '../../data/legal/privacy-policy.md');

    if (!fs.existsSync(filePath)) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Privacy policy not found');
      return;
    }

    const content = fs.readFileSync(filePath, 'utf8');

    res.status(200).json({
      content,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching privacy policy:', error);
    sendErrorResponse(res, 500, 'SERVER_ERROR', 'Failed to fetch privacy policy');
  }
};

/**
 * Get all reference data (industries, skills, job titles, etc.)
 */
export const getReferenceData = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const filePath = path.join(__dirname, '../../data/skills-taxonomy.json');

    if (!fs.existsSync(filePath)) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Reference data not found');
      return;
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const referenceData = JSON.parse(data);

    res.status(200).json(referenceData);
  } catch (error) {
    console.error('Error fetching reference data:', error);
    sendErrorResponse(res, 500, 'SERVER_ERROR', 'Failed to fetch reference data');
  }
};
