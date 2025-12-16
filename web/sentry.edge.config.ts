/**
 * Sentry Edge Configuration
 *
 * Error tracking for Next.js Edge Runtime (middleware, edge functions)
 * Part of UC-133: Production Monitoring and Logging
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,

  // Set sample rate
  tracesSampleRate: 1.0,

  // Environment
  environment: process.env.NODE_ENV || 'development',

  // Only enable in production
  enabled: !!SENTRY_DSN && process.env.NODE_ENV === 'production',

  // Edge-specific options
  debug: false,
});
