/**
 * CSRF Protection Middleware
 *
 * Implements Cross-Site Request Forgery protection using the csrf-csrf library.
 * Protects against unauthorized requests by requiring a valid CSRF token.
 *
 * Usage:
 * - GET /api/csrf-token to obtain a token
 * - Include token in request header: x-csrf-token
 */

import { Request, Response, NextFunction } from "express";
import { doubleCsrf } from "csrf-csrf";
import { csrfConfig } from "../../config/security.config";

// Initialize CSRF protection
const { generateCsrfToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => csrfConfig.secret,

  getSessionIdentifier: (req) => {
    return req.session!.id;
  },

  cookieName: csrfConfig.cookieName,
  cookieOptions: csrfConfig.cookieOptions,

  size: 64,
  ignoredMethods: ["GET", "HEAD", "OPTIONS"],

  getCsrfTokenFromRequest: (req) => {
    return (
      (req.headers[csrfConfig.headerName.toLowerCase()] as string) ||
      req.body?._csrf
    );
  },
});

/**
 * Middleware to generate and send CSRF token
 * Endpoint: GET /api/csrf-token
 */
export const csrfTokenGenerator = (req: Request, res: Response) => {
  try {
    console.log("[CSRF Token Generator] Request received");
    console.log("[CSRF Token Generator] Session exists:", !!req.session);
    console.log("[CSRF Token Generator] Session ID:", req.session?.id);
    console.log("[CSRF Token Generator] Cookies:", req.cookies);
    console.log("[CSRF Token Generator] Headers:", {
      origin: req.headers.origin,
      referer: req.headers.referer,
      cookie: req.headers.cookie
    });

    // Check if session exists
    if (!req.session) {
      console.error("[CSRF Token Generator] Session not found. Session middleware may not be configured properly.");
      return res.status(500).json({
        error: "Session initialization failed",
        message: "Unable to generate CSRF token. Please check server configuration.",
      });
    }

    const token = generateCsrfToken(req, res);
    console.log("[CSRF Token Generator] Token generated successfully");
    res.json({
      token,
      headerName: csrfConfig.headerName,
    });
  } catch (error) {
    console.error("[CSRF Token Generator Error]", error);
    res.status(500).json({
      error: "Failed to generate CSRF token",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * CSRF protection middleware with path exclusions
 */
export const csrfProtection = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.log(`[CSRF Protection] ${req.method} ${req.path}`);

  // Skip CSRF for excluded paths
  if (csrfConfig.excludePaths.some((path) => req.path.startsWith(path))) {
    console.log(`[CSRF Protection] Skipping - path excluded: ${req.path}`);
    return next();
  }

  // Skip CSRF for GET, HEAD, OPTIONS (safe methods)
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    console.log(`[CSRF Protection] Skipping - safe method: ${req.method}`);
    return next();
  }

  console.log(`[CSRF Protection] Applying CSRF check for ${req.method} ${req.path}`);

  // Apply CSRF protection with proper error handling
  doubleCsrfProtection(req, res, (err) => {
    if (err) {
      console.error(`[CSRF Protection] Validation failed for ${req.method} ${req.path}:`, err);
      // Return 403 Forbidden for CSRF validation failures
      return res.status(403).json({
        error: "CSRF validation failed",
        code: "CSRF_ERROR",
        message: "Invalid or missing CSRF token",
      });
    }
    console.log(`[CSRF Protection] Validation passed for ${req.method} ${req.path}`);
    next();
  });
};

export { generateCsrfToken };
