/**
 * Database Configuration
 *
 * Configures Prisma Client with connection pooling and proper logging.
 * Connection pooling is essential for production to optimize database connections.
 *
 * Free Tier Considerations:
 * - Supabase Free Tier: 60 total connections
 * - Recommended pool size: 5-10 connections per backend instance
 * - Use connection pooling mode (?pgbouncer=true in DATABASE_URL)
 */

import { PrismaClient } from '@prisma/client';
import { env, isDevelopment, isProduction } from './environment';

// Configure Prisma Client with environment-specific settings
const prisma = new PrismaClient({
  log: isDevelopment
    ? ['query', 'error', 'warn', 'info']
    : isProduction
    ? ['error']
    : ['error', 'warn'],

  datasources: {
    db: {
      url: env.DATABASE_URL,
    },
  },
});

// Connection pool configuration
// Note: When using Supabase with ?pgbouncer=true, connection pooling is handled by pgBouncer
// These settings are for application-level connection management

/**
 * Test database connection
 */
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$connect();
    console.log('✓ Database connection successful');
    return true;
  } catch (error) {
    console.error('✗ Database connection failed:', error);
    return false;
  }
}

/**
 * Gracefully disconnect from database
 */
export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    console.log('✓ Database disconnected');
  } catch (error) {
    console.error('✗ Error disconnecting from database:', error);
  }
}

/**
 * Get database connection status
 */
export async function getDatabaseStatus(): Promise<{
  connected: boolean;
  latency?: number;
  error?: string;
}> {
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const latency = Date.now() - start;

    return {
      connected: true,
      latency,
    };
  } catch (error: any) {
    return {
      connected: false,
      error: error.message,
    };
  }
}

// Handle application shutdown gracefully
process.on('beforeExit', async () => {
  await disconnectDatabase();
});

// Handle SIGTERM (e.g., from Render.com or other platforms)
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing database connection...');
  await disconnectDatabase();
  process.exit(0);
});

// Handle SIGINT (Ctrl+C)
process.on('SIGINT', async () => {
  console.log('SIGINT received, closing database connection...');
  await disconnectDatabase();
  process.exit(0);
});

export default prisma;
