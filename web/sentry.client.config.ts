/**
 * Sentry Client Configuration
 *
 * Error tracking and monitoring for frontend (browser)
 * Part of UC-133: Production Monitoring and Logging
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

// Debug logging
console.log('🔍 Sentry Client Init:', {
  hasDSN: !!SENTRY_DSN,
  dsnPrefix: SENTRY_DSN?.substring(0, 30),
  nodeEnv: process.env.NODE_ENV,
});

Sentry.init({
  dsn: SENTRY_DSN,

  // Set sample rate for performance monitoring
  tracesSampleRate: 1.0,

  // Environment
  environment: process.env.NODE_ENV || 'development',

  // Enable when DSN is configured (for testing and production)
  enabled: !!SENTRY_DSN,

  // Filter out errors we don't care about
  beforeSend(event, hint) {
    // Filter out browser extension errors
    if (event.exception?.values?.[0]?.value?.includes('chrome-extension://')) {
      return null;
    }

    return event;
  },
});
