/**
 * Sentry Client Configuration
 *
 * Error tracking and monitoring for frontend (browser)
 * Part of UC-133: Production Monitoring and Logging
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

// Validate DSN format - must have key@org pattern
// Valid format: https://<key>@<org>.ingest.sentry.io/<project>
const isValidDSN = SENTRY_DSN && /^https:\/\/[a-zA-Z0-9]+@/.test(SENTRY_DSN);

// Only initialize Sentry if DSN is valid
if (isValidDSN) {
  Sentry.init({
    dsn: SENTRY_DSN,

    // Set sample rate for performance monitoring
    tracesSampleRate: 1.0,

    // Environment
    environment: process.env.NODE_ENV || 'development',

    // Filter out errors we don't care about
    beforeSend(event, hint) {
      // Filter out browser extension errors
      if (event.exception?.values?.[0]?.value?.includes('chrome-extension://')) {
        return null;
      }

      return event;
    },
  });
}
