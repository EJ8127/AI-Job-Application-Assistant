/**
 * Rate Limiting Middleware
 *
 * Implements rate limiting to prevent abuse and DDoS attacks.
 * Uses express-rate-limit with different configurations for different endpoints.
 *
 * Rate Limits:
 * - General API: 100 requests per 15 minutes
 * - Auth endpoints: 5 attempts per 15 minutes
 * - AI endpoints: 20 requests per hour
 */

import rateLimit from 'express-rate-limit';
import { rateLimitConfig } from '../../config/security.config';

/**
 * General API rate limiter
 * Applied to all /api routes
 */
export const generalRateLimiter = rateLimit({
  windowMs: rateLimitConfig.general.windowMs,
  max: rateLimitConfig.general.max,
  message: {
    error: rateLimitConfig.general.message,
    retryAfter: 'Check the Retry-After header for wait time',
  },
  standardHeaders: rateLimitConfig.general.standardHeaders,
  legacyHeaders: rateLimitConfig.general.legacyHeaders,
  // Use IP address for rate limiting
  keyGenerator: (req) => {
    return req.ip || req.socket.remoteAddress || 'unknown';
  },
  // Custom handler for rate limit exceeded
  handler: (req, res) => {
    res.status(429).json({
      error: rateLimitConfig.general.message,
      retryAfter: res.getHeader('Retry-After'),
    });
  },
});

/**
 * Strict rate limiter for authentication endpoints
 * Prevents brute force login attempts
 */
export const authRateLimiter = rateLimit({
  windowMs: rateLimitConfig.auth.windowMs,
  max: rateLimitConfig.auth.max,
  message: {
    error: rateLimitConfig.auth.message,
  },
  skipSuccessfulRequests: rateLimitConfig.auth.skipSuccessfulRequests,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Rate limit by IP + email combination for more precision
    const email = req.body?.email || '';
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    return `${ip}-${email}`;
  },
  handler: (req, res) => {
    res.status(429).json({
      error: rateLimitConfig.auth.message,
      retryAfter: res.getHeader('Retry-After'),
    });
  },
});

/**
 * Rate limiter for AI endpoints
 * More restrictive due to API costs
 */
export const aiRateLimiter = rateLimit({
  windowMs: rateLimitConfig.ai.windowMs,
  max: rateLimitConfig.ai.max,
  message: {
    error: rateLimitConfig.ai.message,
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Rate limit by authenticated user ID if available, otherwise IP
    const userId = (req as any).user?.id || req.ip || 'unknown';
    return `ai-${userId}`;
  },
  handler: (req, res) => {
    res.status(429).json({
      error: rateLimitConfig.ai.message,
      retryAfter: res.getHeader('Retry-After'),
    });
  },
});

/**
 * Create custom rate limiter with specific config
 */
export const createRateLimiter = (windowMs: number, max: number, message: string) => {
  return rateLimit({
    windowMs,
    max,
    message: { error: message },
    standardHeaders: true,
    legacyHeaders: false,
  });
};
