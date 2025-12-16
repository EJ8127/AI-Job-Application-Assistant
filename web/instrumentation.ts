/**
 * Next.js Instrumentation
 *
 * Initializes Sentry for:
 * - Server runtime
 * - Edge runtime
 *
 * Replaces:
 * - sentry.server.config.ts
 * - sentry.edge.config.ts
 *
 * Part of UC-133: Production Monitoring and Logging
 */

import * as Sentry from "@sentry/nextjs";

export function register() {
  const SENTRY_DSN =
    process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

  if (!SENTRY_DSN) {
    // Avoid initializing Sentry if DSN is missing
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,

    // Performance monitoring
    tracesSampleRate: 1.0,

    // Environment
    environment: process.env.NODE_ENV || "development",

    // Enable when DSN exists
    enabled: true,

    // Keep logs quiet
    debug: false,
  });
}

/**
 * Capture errors that occur during request handling
 * (including nested React Server Components)
 */
export const onRequestError = Sentry.captureRequestError;
