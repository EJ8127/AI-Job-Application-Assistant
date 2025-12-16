/**
 * HTTP Response Caching Middleware
 *
 * Caches HTTP responses in Redis to reduce database queries and improve performance.
 * Automatically handles cache invalidation and respects cache-control headers.
 *
 * Usage:
 * - Apply to GET endpoints only
 * - Configure TTL per route
 * - Supports user-specific caching
 */

import { Request, Response, NextFunction } from 'express';
import CacheService from '../../services/cache.service';
import { isRedisConnected } from '../../config/redis.config';

/**
 * Create cache middleware with custom TTL
 */
export const cacheMiddleware = (ttl: number = 300) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Skip if Redis not connected
    if (!isRedisConnected()) {
      return next();
    }

    try {
      // Generate cache key from URL and user ID (if authenticated)
      // Auth middleware sets req.userId, not req.user.id
      const userId = (req as any).userId || (req as any).user?.id || 'anonymous';
      const cacheKey = `http:${userId}:${req.originalUrl}`;

      console.log(`[Cache Middleware] Cache key:`, cacheKey);

      // Try to get from cache
      const cached = await CacheService.get<any>(cacheKey);
      if (cached) {
        console.log(`[Cache Middleware] Cache HIT for:`, cacheKey);
        // Set cache headers
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('Cache-Control', `public, max-age=${ttl}`);
        return res.json(cached);
      }

      console.log(`[Cache Middleware] Cache MISS for:`, cacheKey);

      // Store original res.json function
      const originalJson = res.json.bind(res);

      // Override res.json to cache response
      res.json = function (body: any) {
        // Cache the response
        CacheService.set(cacheKey, body, ttl).catch(err => {
          console.error('Cache middleware error:', err);
        });

        // Set cache headers
        res.setHeader('X-Cache', 'MISS');
        res.setHeader('Cache-Control', `public, max-age=${ttl}`);

        // Call original json function
        return originalJson(body);
      } as any;

      next();
    } catch (error: any) {
      console.error('Cache middleware error:', error.message);
      next();
    }
  };
};

/**
 * Cache invalidation middleware
 * Use after POST/PUT/DELETE requests to invalidate related cache
 */
export const invalidateCacheMiddleware = (pattern: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Store original res.json function
    const originalJson = res.json.bind(res);

    // Override res.json to invalidate cache after successful response
    res.json = function (body: any) {
      // Only invalidate on successful responses (2xx)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const userId = (req as any).user?.id || 'anonymous';
        const cachePattern = pattern.replace(':userId', userId);

        CacheService.deletePattern(cachePattern).catch(err => {
          console.error('Cache invalidation error:', err);
        });
      }

      return originalJson(body);
    } as any;

    next();
  };
};

/**
 * No-cache middleware
 * Force no caching for sensitive endpoints
 */
export const noCacheMiddleware = (req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
};

/**
 * Cache configuration presets
 */
export const CachePresets = {
  // 5 minutes - for frequently changing data
  short: cacheMiddleware(300),

  // 15 minutes - for moderately stable data
  medium: cacheMiddleware(900),

  // 1 hour - for stable data
  long: cacheMiddleware(3600),

  // 24 hours - for very stable data
  veryLong: cacheMiddleware(86400),
};
