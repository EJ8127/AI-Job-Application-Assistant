/**
 * Cache Service
 *
 * High-level caching service with Redis backend.
 * Provides graceful fallback if Redis is unavailable.
 *
 * Features:
 * - TTL-based caching
 * - Automatic cache invalidation
 * - Pattern-based cache clearing
 * - JSON serialization/deserialization
 */

import { getRedisClient, isRedisConnected } from '../config/redis.config';

// Default cache TTL (time to live) in seconds
const DEFAULT_TTL = parseInt(process.env.CACHE_TTL || '300', 10); // 5 minutes

/**
 * Cache Service
 */
export class CacheService {
  /**
   * Get value from cache
   */
  static async get<T>(key: string): Promise<T | null> {
    if (!isRedisConnected()) {
      return null;
    }

    try {
      const client = getRedisClient();
      if (!client) return null;

      const value = await client.get(key);
      if (!value) return null;

      return JSON.parse(value) as T;
    } catch (error: any) {
      console.error(`Cache get error for key ${key}:`, error.message);
      return null;
    }
  }

  /**
   * Set value in cache with TTL
   */
  static async set(key: string, value: any, ttl: number = DEFAULT_TTL): Promise<boolean> {
    if (!isRedisConnected()) {
      return false;
    }

    try {
      const client = getRedisClient();
      if (!client) return false;

      const serialized = JSON.stringify(value);
      await client.setex(key, ttl, serialized);
      return true;
    } catch (error: any) {
      console.error(`Cache set error for key ${key}:`, error.message);
      return false;
    }
  }

  /**
   * Delete value from cache
   */
  static async delete(key: string): Promise<boolean> {
    if (!isRedisConnected()) {
      return false;
    }

    try {
      const client = getRedisClient();
      if (!client) return false;

      await client.del(key);
      return true;
    } catch (error: any) {
      console.error(`Cache delete error for key ${key}:`, error.message);
      return false;
    }
  }

  /**
   * Delete multiple keys matching pattern
   */
  static async deletePattern(pattern: string): Promise<number> {
    if (!isRedisConnected()) {
      return 0;
    }

    try {
      const client = getRedisClient();
      if (!client) return 0;

      const keys = await client.keys(pattern);
      if (keys.length === 0) return 0;

      await client.del(...keys);
      return keys.length;
    } catch (error: any) {
      console.error(`Cache deletePattern error for pattern ${pattern}:`, error.message);
      return 0;
    }
  }

  /**
   * Check if key exists in cache
   */
  static async exists(key: string): Promise<boolean> {
    if (!isRedisConnected()) {
      return false;
    }

    try {
      const client = getRedisClient();
      if (!client) return false;

      const exists = await client.exists(key);
      return exists === 1;
    } catch (error: any) {
      console.error(`Cache exists error for key ${key}:`, error.message);
      return false;
    }
  }

  /**
   * Get TTL for key
   */
  static async getTTL(key: string): Promise<number> {
    if (!isRedisConnected()) {
      return -1;
    }

    try {
      const client = getRedisClient();
      if (!client) return -1;

      return await client.ttl(key);
    } catch (error: any) {
      console.error(`Cache getTTL error for key ${key}:`, error.message);
      return -1;
    }
  }

  /**
   * Increment counter
   */
  static async increment(key: string, amount: number = 1): Promise<number> {
    if (!isRedisConnected()) {
      return 0;
    }

    try {
      const client = getRedisClient();
      if (!client) return 0;

      return await client.incrby(key, amount);
    } catch (error: any) {
      console.error(`Cache increment error for key ${key}:`, error.message);
      return 0;
    }
  }

  /**
   * Wrap function with cache
   * Caches function result based on key
   */
  static async wrap<T>(
    key: string,
    fn: () => Promise<T>,
    ttl: number = DEFAULT_TTL
  ): Promise<T> {
    // Try to get from cache first
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Execute function and cache result
    const result = await fn();
    await this.set(key, result, ttl);
    return result;
  }
}

/**
 * Cache key builders for common entities
 */
export const CacheKeys = {
  user: (userId: string) => `user:${userId}`,
  userProfile: (userId: string) => `user:${userId}:profile`,
  jobOpportunity: (jobId: string) => `job:${jobId}`,
  jobList: (page: number, limit: number) => `jobs:list:${page}:${limit}`,
  application: (appId: string) => `application:${appId}`,
  userApplications: (userId: string) => `user:${userId}:applications`,
  company: (companyId: string) => `company:${companyId}`,
  contacts: (userId: string) => `user:${userId}:contacts`,
  teams: (userId: string) => `user:${userId}:teams`,
  teamMembers: (teamId: string) => `team:${teamId}:members`,
};

/**
 * Cache invalidation helpers
 */
export const CacheInvalidation = {
  // Invalidate all user-related cache
  invalidateUser: async (userId: string) => {
    await CacheService.deletePattern(`user:${userId}:*`);
    await CacheService.delete(CacheKeys.user(userId));
  },

  // Invalidate job-related cache
  invalidateJob: async (jobId: string) => {
    await CacheService.delete(CacheKeys.jobOpportunity(jobId));
    await CacheService.deletePattern('jobs:list:*');
  },

  // Invalidate application cache
  invalidateApplication: async (appId: string, userId: string) => {
    await CacheService.delete(CacheKeys.application(appId));
    await CacheService.delete(CacheKeys.userApplications(userId));
  },

  // Invalidate team cache
  invalidateTeam: async (teamId: string) => {
    await CacheService.deletePattern(`team:${teamId}:*`);
  },
};

export default CacheService;
