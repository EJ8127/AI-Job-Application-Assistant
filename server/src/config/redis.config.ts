/**
 * Redis Configuration
 *
 * Configures Redis connection with retry logic and error handling.
 * Supports both Upstash and Redis Cloud.
 *
 * Features:
 * - Automatic reconnection with exponential backoff
 * - Graceful degradation if Redis is unavailable
 * - Connection pooling for performance
 */

import Redis from "ioredis";
import { env, isProduction } from "./environment";

// Redis connection URL from environment
const REDIS_URL = process.env.REDIS_URL || "";

// Check if Redis is enabled
export const isRedisEnabled = !!REDIS_URL && REDIS_URL.length > 0;

let redisClient: Redis | null = null;
let isConnected = false;

/**
 * Redis configuration options
 */
const redisOptions: any = {
  // Retry strategy with exponential backoff
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    console.log(`Redis reconnecting in ${delay}ms (attempt ${times})`);
    return delay;
  },

  // Connection timeout
  connectTimeout: 10000,

  // Max retry attempts before giving up
  maxRetriesPerRequest: 3,

  // Enable offline queue
  enableOfflineQueue: true,

  // Lazy connect (don't connect until first command)
  lazyConnect: false,

  // Keep alive
  keepAlive: 30000,
};

/**
 * Initialize Redis connection
 */
export const initializeRedis = async (): Promise<Redis | null> => {

  if (!isRedisEnabled) {
    console.log("⚠ Redis is not configured. Caching is disabled.");
    return null;
  }

  try {
    // Parse Redis URL
    if (REDIS_URL.startsWith("redis://") || REDIS_URL.startsWith("rediss://")) {
      redisClient = new Redis(REDIS_URL, redisOptions);
    } else {
      // Upstash format
      redisClient = new Redis(REDIS_URL, redisOptions);
    }

    // Event handlers
    redisClient.on("connect", () => {
      console.log("✓ Redis connecting...");
    });

    redisClient.on("ready", () => {
      isConnected = true;
      console.log("✓ Redis connected successfully");
    });

    redisClient.on("error", (err) => {
      console.error("✗ Redis error:", err.message);
      isConnected = false;
    });

    redisClient.on("close", () => {
      console.log("⚠ Redis connection closed");
      isConnected = false;
    });

    redisClient.on("reconnecting", () => {
      console.log("⟳ Redis reconnecting...");
    });

    // Test connection
    await redisClient.ping();
    console.log("✓ Redis ping successful");

    return redisClient;
  } catch (error: any) {
    console.error("✗ Failed to initialize Redis:", error.message);
    console.log("⚠ Application will run without caching");
    return null;
  }
};

/**
 * Get Redis client instance
 */
export const getRedisClient = (): Redis | null => {
  return redisClient;
};

/**
 * Check if Redis is connected
 */
export const isRedisConnected = (): boolean => {
  return isConnected && redisClient !== null;
};

/**
 * Close Redis connection
 */
export const closeRedis = async (): Promise<void> => {
  if (redisClient) {
    try {
      await redisClient.quit();
      console.log("✓ Redis connection closed gracefully");
    } catch (error: any) {
      console.error("✗ Error closing Redis connection:", error.message);
    }
  }
};

/**
 * Flush all Redis cache (use with caution)
 */
export const flushRedisCache = async (): Promise<boolean> => {
  if (!isRedisConnected() || !redisClient) {
    return false;
  }

  try {
    await redisClient.flushall();
    console.log("✓ Redis cache flushed");
    return true;
  } catch (error: any) {
    console.error("✗ Error flushing Redis cache:", error.message);
    return false;
  }
};

// Graceful shutdown handlers
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, closing Redis connection...");
  await closeRedis();
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, closing Redis connection...");
  await closeRedis();
});

export default redisClient;
