/**
 * Environment Configuration Module
 *
 * Provides type-safe access to environment variables with validation.
 * All environment variables are validated on application startup.
 *
 * Usage:
 *   import { env } from './config/environment';
 *   console.log(env.PORT);
 *   console.log(env.DATABASE_URL);
 */

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config();

// Define the shape of our environment configuration
interface EnvironmentConfig {
  // Application
  NODE_ENV: 'development' | 'staging' | 'production' | 'test';
  PORT: number;
  API_URL: string;
  CLIENT_URL: string;

  // Database
  DATABASE_URL: string;
  DB_POOL_MIN: number;
  DB_POOL_MAX: number;
  DB_CONNECTION_TIMEOUT: number;

  // Firebase
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;

  // JWT
  JWT_SECRET: string;
  JWT_EXPIRY: string;

  // OAuth
  LINKEDIN_CLIENT_ID?: string;
  LINKEDIN_CLIENT_SECRET?: string;

  // AI Services
  OPENAI_API_KEY?: string;
  GOOGLE_GEMINI_API_KEY?: string;

  // Email
  EMAIL_HOST?: string;
  EMAIL_PORT?: number;
  EMAIL_USER?: string;
  EMAIL_PASSWORD?: string;
  EMAIL_FROM?: string;

  // Logging
  LOG_LEVEL: 'error' | 'warn' | 'info' | 'debug';
  LOG_FORMAT: 'json' | 'simple';

  // Feature Flags
  FEATURE_AI_RESUME_ANALYSIS: boolean;
  FEATURE_TEAM_COLLABORATION: boolean;
  FEATURE_EMAIL_TRACKING: boolean;
  FEATURE_GITHUB_INTEGRATION: boolean;
  FEATURE_LINKEDIN_INTEGRATION: boolean;
  FEATURE_ADVANCED_ANALYTICS: boolean;
  FEATURE_APPLICATION_QUALITY_SCORING: boolean;

  // Security
  CSRF_SECRET?: string;
  RATE_LIMIT_MAX_REQUESTS: number;
  RATE_LIMIT_WINDOW_MINUTES: number;
  SESSION_SECRET?: string;
  SESSION_TIMEOUT: number;
  CORS_ORIGINS: string[];
}

/**
 * Parse a string to boolean
 */
function parseBoolean(value: string | undefined, defaultValue: boolean = false): boolean {
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
}

/**
 * Parse a string to number
 */
function parseNumber(value: string | undefined, defaultValue: number): number {
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Get required environment variable or throw error
 */
function getRequired(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/**
 * Get optional environment variable
 */
function getOptional(key: string, defaultValue: string = ''): string {
  return process.env[key] || defaultValue;
}

/**
 * Validate environment variables and create configuration object
 */
function validateAndLoadEnvironment(): EnvironmentConfig {
  // Validate NODE_ENV
  const nodeEnv = getOptional('NODE_ENV', 'development');
  if (!['development', 'staging', 'production', 'test'].includes(nodeEnv)) {
    throw new Error(`Invalid NODE_ENV: ${nodeEnv}. Must be development, staging, or production.`);
  }

  // Validate LOG_LEVEL
  const logLevel = getOptional('LOG_LEVEL', 'debug');
  if (!['error', 'warn', 'info', 'debug'].includes(logLevel)) {
    throw new Error(`Invalid LOG_LEVEL: ${logLevel}. Must be error, warn, info, or debug.`);
  }

  // Validate LOG_FORMAT
  const logFormat = getOptional('LOG_FORMAT', 'simple');
  if (!['json', 'simple'].includes(logFormat)) {
    throw new Error(`Invalid LOG_FORMAT: ${logFormat}. Must be json or simple.`);
  }

  // Parse CORS origins
  const corsOrigins = getOptional('CORS_ORIGINS', getOptional('CLIENT_URL', 'http://localhost:3000'));
  const corsOriginsArray = corsOrigins.split(',').map(origin => origin.trim());

  // Build configuration object
  const config: EnvironmentConfig = {
    // Application
    NODE_ENV: nodeEnv as 'development' | 'staging' | 'production',
    PORT: parseNumber(process.env.PORT, 5000),
    API_URL: getOptional('API_URL', `http://localhost:${process.env.PORT || 5000}`),
    CLIENT_URL: getOptional('CLIENT_URL', 'http://localhost:3000'),

    // Database
    DATABASE_URL: getRequired('DATABASE_URL'),
    DB_POOL_MIN: parseNumber(process.env.DB_POOL_MIN, 2),
    DB_POOL_MAX: parseNumber(process.env.DB_POOL_MAX, 10),
    DB_CONNECTION_TIMEOUT: parseNumber(process.env.DB_CONNECTION_TIMEOUT, 10000),

    // Firebase
    FIREBASE_PROJECT_ID: getRequired('FIREBASE_PROJECT_ID'),
    FIREBASE_CLIENT_EMAIL: getRequired('FIREBASE_CLIENT_EMAIL'),
    FIREBASE_PRIVATE_KEY: getRequired('FIREBASE_PRIVATE_KEY'),

    // JWT
    JWT_SECRET: getRequired('JWT_SECRET'),
    JWT_EXPIRY: getOptional('JWT_EXPIRY', '7d'),

    // OAuth
    LINKEDIN_CLIENT_ID: getOptional('LINKEDIN_CLIENT_ID'),
    LINKEDIN_CLIENT_SECRET: getOptional('LINKEDIN_CLIENT_SECRET'),

    // AI Services
    OPENAI_API_KEY: getOptional('OPENAI_API_KEY'),
    GOOGLE_GEMINI_API_KEY: getOptional('GOOGLE_GEMINI_API_KEY'),

    // Email
    EMAIL_HOST: getOptional('EMAIL_HOST'),
    EMAIL_PORT: parseNumber(process.env.EMAIL_PORT, 587),
    EMAIL_USER: getOptional('EMAIL_USER'),
    EMAIL_PASSWORD: getOptional('EMAIL_PASSWORD'),
    EMAIL_FROM: getOptional('EMAIL_FROM'),

    // Logging
    LOG_LEVEL: logLevel as 'error' | 'warn' | 'info' | 'debug',
    LOG_FORMAT: logFormat as 'json' | 'simple',

    // Feature Flags
    FEATURE_AI_RESUME_ANALYSIS: parseBoolean(process.env.FEATURE_AI_RESUME_ANALYSIS, true),
    FEATURE_TEAM_COLLABORATION: parseBoolean(process.env.FEATURE_TEAM_COLLABORATION, true),
    FEATURE_EMAIL_TRACKING: parseBoolean(process.env.FEATURE_EMAIL_TRACKING, true),
    FEATURE_GITHUB_INTEGRATION: parseBoolean(process.env.FEATURE_GITHUB_INTEGRATION, true),
    FEATURE_LINKEDIN_INTEGRATION: parseBoolean(process.env.FEATURE_LINKEDIN_INTEGRATION, true),
    FEATURE_ADVANCED_ANALYTICS: parseBoolean(process.env.FEATURE_ADVANCED_ANALYTICS, true),
    FEATURE_APPLICATION_QUALITY_SCORING: parseBoolean(process.env.FEATURE_APPLICATION_QUALITY_SCORING, true),

    // Security
    CSRF_SECRET: getOptional('CSRF_SECRET', 'default-csrf-secret-change-in-production'),
    RATE_LIMIT_MAX_REQUESTS: parseNumber(process.env.RATE_LIMIT_MAX_REQUESTS, 100),
    RATE_LIMIT_WINDOW_MINUTES: parseNumber(process.env.RATE_LIMIT_WINDOW_MINUTES, 15),
    SESSION_SECRET: getOptional('SESSION_SECRET'),
    SESSION_TIMEOUT: parseNumber(process.env.SESSION_TIMEOUT, 86400000), // 24 hours
    CORS_ORIGINS: corsOriginsArray,
  };

  return config;
}

// Export singleton configuration instance
export const env = validateAndLoadEnvironment();

// Export helper to check if we're in production
export const isProduction = env.NODE_ENV === 'production';
export const isDevelopment = env.NODE_ENV === 'development';
export const isStaging = env.NODE_ENV === 'staging';

// Log configuration on startup (excluding sensitive data)
if (isDevelopment) {
  console.log('='.repeat(80));
  console.log('ENVIRONMENT CONFIGURATION');
  console.log('='.repeat(80));
  console.log(`NODE_ENV: ${env.NODE_ENV}`);
  console.log(`PORT: ${env.PORT}`);
  console.log(`API_URL: ${env.API_URL}`);
  console.log(`CLIENT_URL: ${env.CLIENT_URL}`);
  console.log(`LOG_LEVEL: ${env.LOG_LEVEL}`);
  console.log(`LOG_FORMAT: ${env.LOG_FORMAT}`);
  console.log(`CORS_ORIGINS: ${env.CORS_ORIGINS.join(', ')}`);
  console.log(`DATABASE_URL: ${env.DATABASE_URL.substring(0, 30)}...`);
  console.log('='.repeat(80));
  console.log('FEATURE FLAGS:');
  console.log(`  AI Resume Analysis: ${env.FEATURE_AI_RESUME_ANALYSIS}`);
  console.log(`  Team Collaboration: ${env.FEATURE_TEAM_COLLABORATION}`);
  console.log(`  Email Tracking: ${env.FEATURE_EMAIL_TRACKING}`);
  console.log(`  GitHub Integration: ${env.FEATURE_GITHUB_INTEGRATION}`);
  console.log(`  LinkedIn Integration: ${env.FEATURE_LINKEDIN_INTEGRATION}`);
  console.log(`  Advanced Analytics: ${env.FEATURE_ADVANCED_ANALYTICS}`);
  console.log(`  Application Quality Scoring: ${env.FEATURE_APPLICATION_QUALITY_SCORING}`);
  console.log('='.repeat(80));
}
