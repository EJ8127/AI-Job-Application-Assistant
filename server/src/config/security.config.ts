/**
 * Security Configuration
 *
 * Centralized security settings for CSRF protection, rate limiting, and security headers.
 * Designed for production security hardening while maintaining development flexibility.
 */

import { env, isProduction } from "./environment";
import type { HelmetOptions } from "helmet";

/**
 * CSRF Protection Configuration
 */
export const csrfConfig = {
  // Secret for signing CSRF tokens (from environment)
  secret: env.CSRF_SECRET || "default-csrf-secret-change-in-production",

  // Cookie settings for CSRF token
  cookieName: "csrf-token",
  cookieOptions: {
    httpOnly: true,
    secure: isProduction, // HTTPS only in production
    sameSite: isProduction ? ("none" as const) : ("lax" as const),
    maxAge: 3600000, // 1 hour
  },

  // Header name for CSRF token
  headerName: "x-csrf-token",

  // Exclude these paths from CSRF protection
  // Note: These paths are relative to /api since CSRF middleware is mounted there
  excludePaths: [
    "/auth/login",
    "/auth/register",
    "/auth/logout",
    "/auth/linkedin",
    "/auth/linkedin/callback",
    "/auth/github",
    "/auth/github/callback",
    "/auth/verify",
    "/health",
  ],
};

/**
 * Rate Limiting Configuration
 */
export const rateLimitConfig = {
  // General API rate limit
  general: {
    windowMs: (env.RATE_LIMIT_WINDOW_MINUTES || 15) * 60 * 1000, // 15 minutes default
    max: env.RATE_LIMIT_MAX_REQUESTS || 100, // 100 requests per window
    message: "Too many requests from this IP, please try again later.",
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers
  },

  // Strict rate limit for auth endpoints
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 login attempts per window
    message: "Too many login attempts, please try again later.",
    skipSuccessfulRequests: true, // Don't count successful logins
  },

  // AI endpoints (more restrictive due to API costs)
  ai: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 20, // 20 AI requests per hour
    message: "AI request limit reached, please try again later.",
  },
};

/**
 * Security Headers Configuration (Enhanced Helmet)
 */
export const securityHeadersConfig: HelmetOptions = {
  // Content Security Policy
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'", // Required for Next.js
        "'unsafe-eval'", // Required for Next.js dev mode
        "https://www.googletagmanager.com",
      ],
      styleSrc: [
        "'self'",
        "'unsafe-inline'", // Required for styled-components/emotion
        "https://fonts.googleapis.com",
      ],
      imgSrc: [
        "'self'",
        "data:",
        "blob:",
        "https://*.supabase.co",
        "https://lh3.googleusercontent.com", // Google avatars
        "https://avatars.githubusercontent.com", // GitHub avatars
        "https://media.licdn.com", // LinkedIn images
      ],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      connectSrc: [
        "'self'",
        "https://*.supabase.co",
        "https://firebasestorage.googleapis.com",
        "https://identitytoolkit.googleapis.com",
        isProduction ? "" : "ws://localhost:*", // WebSocket for Next.js dev mode
      ].filter(Boolean),
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null,
    },
  },

  // HTTP Strict Transport Security
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },

  // Cross-Origin policies
  crossOriginEmbedderPolicy: false, // Disabled to allow external images
  crossOriginResourcePolicy: { policy: "cross-origin" },

  // X-Frame-Options
  frameguard: {
    action: "deny",
  },

  // X-Content-Type-Options
  noSniff: true,

  // Referrer-Policy
  referrerPolicy: {
    policy: "strict-origin-when-cross-origin",
  },
};

export const permissionsPolicyConfig = {
  geolocation: [],
  microphone: [],
  camera: [],
  payment: [],
  usb: [],
  magnetometer: [],
};

/**
 * Input Sanitization Configuration
 */
export const sanitizationConfig = {
  // XSS filter options
  xss: {
    whiteList: {
      // Allow safe HTML tags for rich text content
      p: [],
      br: [],
      strong: [],
      em: [],
      u: [],
      h1: [],
      h2: [],
      h3: [],
      ul: [],
      ol: [],
      li: [],
      a: ["href", "title", "target"],
    },
    stripIgnoreTag: true,
    stripIgnoreTagBody: ["script", "style"],
  },

  // Fields to sanitize in request body
  sanitizeFields: [
    "name",
    "description",
    "notes",
    "message",
    "content",
    "bio",
    "title",
  ],
};

/**
 * Allowed file upload MIME types
 */
export const allowedMimeTypes = {
  images: ["image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp"],
  documents: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
};
