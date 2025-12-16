/**
 * Enhanced Database Connection Pooling Configuration
 *
 * Optimizes Prisma connection pooling for production scale.
 * Configures connection limits, timeouts, and monitoring.
 *
 * Free Tier Considerations:
 * - Supabase Free: 60 total connections
 * - Recommended: 5-10 connections per instance
 * - Use pgBouncer (?pgbouncer=true) for connection pooling
 */

import { env } from './environment';

/**
 * Database connection pool configuration
 */
export const poolConfig = {
  // Minimum number of connections to maintain
  min: parseInt(process.env.DB_POOL_MIN || '2', 10),

  // Maximum number of connections in pool
  max: parseInt(process.env.DB_POOL_MAX || '10', 10),

  // Connection timeout in milliseconds
  connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '10000', 10),

  // Idle timeout in milliseconds (close idle connections after this time)
  idleTimeout: parseInt(process.env.DB_IDLE_TIMEOUT || '30000', 10),

  // Maximum lifetime of a connection in milliseconds
  maxLifetime: parseInt(process.env.DB_MAX_LIFETIME || '3600000', 10), // 1 hour

  // Enable connection pool logging
  logPoolStats: process.env.LOG_POOL_STATS === 'true',
};

/**
 * Get recommended pool size based on environment
 */
export const getRecommendedPoolSize = (): { min: number; max: number } => {
  const env = process.env.NODE_ENV;

  switch (env) {
    case 'production':
      return { min: 5, max: 10 };
    case 'staging':
      return { min: 3, max: 7 };
    case 'development':
    default:
      return { min: 2, max: 5 };
  }
};

/**
 * Validate pool configuration
 */
export const validatePoolConfig = (): boolean => {
  if (poolConfig.min > poolConfig.max) {
    console.error('❌ Invalid pool config: min > max');
    return false;
  }

  if (poolConfig.max > 60) {
    console.warn('⚠ Pool max exceeds Supabase free tier limit (60 connections)');
  }

  return true;
};

/**
 * Database query performance monitoring
 */
export class QueryMonitor {
  private static queryTimes: number[] = [];
  private static readonly MAX_SAMPLES = 100;

  /**
   * Record query execution time
   */
  static recordQuery(duration: number): void {
    this.queryTimes.push(duration);

    // Keep only last N samples
    if (this.queryTimes.length > this.MAX_SAMPLES) {
      this.queryTimes.shift();
    }
  }

  /**
   * Get average query time
   */
  static getAverageQueryTime(): number {
    if (this.queryTimes.length === 0) return 0;

    const sum = this.queryTimes.reduce((a, b) => a + b, 0);
    return sum / this.queryTimes.length;
  }

  /**
   * Get query time percentiles
   */
  static getPercentiles(): { p50: number; p95: number; p99: number } {
    if (this.queryTimes.length === 0) {
      return { p50: 0, p95: 0, p99: 0 };
    }

    const sorted = [...this.queryTimes].sort((a, b) => a - b);
    const len = sorted.length;

    return {
      p50: sorted[Math.floor(len * 0.5)],
      p95: sorted[Math.floor(len * 0.95)],
      p99: sorted[Math.floor(len * 0.99)],
    };
  }

  /**
   * Get query statistics
   */
  static getStats(): {
    avgTime: number;
    minTime: number;
    maxTime: number;
    percentiles: { p50: number; p95: number; p99: number };
  } {
    if (this.queryTimes.length === 0) {
      return {
        avgTime: 0,
        minTime: 0,
        maxTime: 0,
        percentiles: { p50: 0, p95: 0, p99: 0 },
      };
    }

    return {
      avgTime: this.getAverageQueryTime(),
      minTime: Math.min(...this.queryTimes),
      maxTime: Math.max(...this.queryTimes),
      percentiles: this.getPercentiles(),
    };
  }

  /**
   * Reset statistics
   */
  static reset(): void {
    this.queryTimes = [];
  }
}

/**
 * Log pool statistics periodically
 */
export const startPoolMonitoring = (): void => {
  if (!poolConfig.logPoolStats) return;

  setInterval(() => {
    const stats = QueryMonitor.getStats();
    console.log('📊 Database Pool Statistics:', {
      config: poolConfig,
      queryStats: stats,
    });
  }, 60000); // Log every minute
};

export default poolConfig;
