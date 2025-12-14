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

import { Request, Response, NextFunction } from 'express';
import { doubleCsrf } from 'csrf-csrf';
import { csrfConfig } from '../../config/security.config';

// Initialize CSRF protection
const { generateToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => csrfConfig.secret,
  cookieName: csrfConfig.cookieName,
  cookieOptions: csrfConfig.cookieOptions,
  size: 64, // Token length
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'], // Don't require CSRF for safe methods
  getTokenFromRequest: (req) => {
    // Check header first, then body
    return req.headers[csrfConfig.headerName] as string || req.body?._csrf;
  },
});

/**
 * Middleware to generate and send CSRF token
 * Endpoint: GET /api/csrf-token
 */
export const csrfTokenGenerator = (req: Request, res: Response) => {
  const token = generateToken(req, res);
  res.json({
    token,
    headerName: csrfConfig.headerName,
  });
};

/**
 * CSRF protection middleware with path exclusions
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // Skip CSRF for excluded paths
  if (csrfConfig.excludePaths.some(path => req.path.startsWith(path))) {
    return next();
  }

  // Skip CSRF for GET, HEAD, OPTIONS (safe methods)
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Apply CSRF protection
  doubleCsrfProtection(req, res, next);
};

export { generateToken };
