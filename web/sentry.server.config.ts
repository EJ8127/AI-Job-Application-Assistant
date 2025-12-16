/**
 * Sentry Server Configuration
 *
 * Error tracking for Next.js server-side rendering and API routes
 * Part of UC-133: Production Monitoring and Logging
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,

  // Set sample rate for performance monitoring
  tracesSampleRate: 1.0,

  // Environment
  environment: process.env.NODE_ENV || 'development',

  // Enable when DSN is configured (for testing and production)
  enabled: !!SENTRY_DSN,

  // Server-specific options
  debug: false,
});
