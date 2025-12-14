/**
 * Compression Middleware
 *
 * Enables gzip/Brotli compression for HTTP responses.
 * Reduces response size by 70-90% for text-based content.
 *
 * Features:
 * - Automatic compression for text-based responses
 * - Configurable compression levels
 * - Threshold-based compression (skip small responses)
 */

import compression from 'compression';
import { Request, Response } from 'express';

/**
 * Compression filter
 * Determines which responses should be compressed
 */
const shouldCompress = (req: Request, res: Response): boolean => {
  // Don't compress if client explicitly says no
  if (req.headers['x-no-compression']) {
    return false;
  }

  // Use compression's default filter
  return compression.filter(req, res);
};

/**
 * Compression middleware with optimal settings
 */
export const compressionMiddleware = compression({
  // Compression filter
  filter: shouldCompress,

  // Compression level (0-9, 6 is optimal balance)
  level: 6,

  // Only compress responses larger than 1KB
  threshold: 1024,

  // Compression strategy
  strategy: 0, // Default strategy

  // Memory level (1-9, 8 is default)
  memLevel: 8,

  // Window bits (9-15, 15 is max compression)
  windowBits: 15,
});

/**
 * High compression middleware
 * Use for static assets that can be compressed once and cached
 */
export const highCompressionMiddleware = compression({
  filter: shouldCompress,
  level: 9, // Maximum compression
  threshold: 512,
});

/**
 * Fast compression middleware
 * Use for dynamic content that needs quick response
 */
export const fastCompressionMiddleware = compression({
  filter: shouldCompress,
  level: 3, // Fast compression
  threshold: 2048,
});

export default compressionMiddleware;
