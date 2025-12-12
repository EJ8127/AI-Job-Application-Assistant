/**
 * Logger Configuration
 *
 * Provides a centralized logging system with environment-specific settings.
 * Uses console-based logging for simplicity and compatibility.
 *
 * Log Levels (from highest to lowest priority):
 * - error: Critical errors that require immediate attention
 * - warn: Warning messages about potential issues
 * - info: General informational messages
 * - debug: Detailed debug information (development only)
 *
 * Usage:
 *   import { logger } from './config/logger';
 *
 *   logger.info('User logged in', { userId: '123' });
 *   logger.error('Database connection failed', { error: err.message });
 *   logger.debug('Request details', { method: 'GET', path: '/api/users' });
 */

import { env, isProduction, isDevelopment } from './environment';

/**
 * Log level type
 */
type LogLevel = 'error' | 'warn' | 'info' | 'debug';

/**
 * Log levels with numeric priority
 */
const LOG_LEVELS: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

/**
 * ANSI color codes for console output
 */
const COLORS: Record<LogLevel, string> = {
  error: '\x1b[31m', // Red
  warn: '\x1b[33m', // Yellow
  info: '\x1b[36m', // Cyan
  debug: '\x1b[35m', // Magenta
};

const RESET = '\x1b[0m';

/**
 * Logger class
 */
class Logger {
  private level: LogLevel;
  private format: 'json' | 'simple';

  constructor() {
    this.level = env.LOG_LEVEL;
    this.format = env.LOG_FORMAT;
  }

  /**
   * Check if a log level should be logged based on current configuration
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] <= LOG_LEVELS[this.level];
  }

  /**
   * Format a log message
   */
  private formatMessage(
    level: LogLevel,
    message: string,
    meta?: Record<string, any>
  ): string {
    const timestamp = new Date().toISOString();

    if (this.format === 'json') {
      // JSON format (production)
      const logObject = {
        timestamp,
        level,
        message,
        ...meta,
      };
      return JSON.stringify(logObject);
    } else {
      // Simple format (development)
      const color = COLORS[level];
      const levelStr = level.toUpperCase().padEnd(5);
      const metaStr = meta && Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
      return `${color}[${timestamp}] ${levelStr}${RESET} ${message}${metaStr}`;
    }
  }

  /**
   * Log a message
   */
  private log(level: LogLevel, message: string, meta?: Record<string, any>): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const formattedMessage = this.formatMessage(level, message, meta);

    // Use appropriate console method
    switch (level) {
      case 'error':
        console.error(formattedMessage);
        break;
      case 'warn':
        console.warn(formattedMessage);
        break;
      case 'info':
        console.info(formattedMessage);
        break;
      case 'debug':
        console.debug(formattedMessage);
        break;
    }
  }

  /**
   * Log an error message
   */
  error(message: string, meta?: Record<string, any>): void {
    this.log('error', message, meta);
  }

  /**
   * Log a warning message
   */
  warn(message: string, meta?: Record<string, any>): void {
    this.log('warn', message, meta);
  }

  /**
   * Log an info message
   */
  info(message: string, meta?: Record<string, any>): void {
    this.log('info', message, meta);
  }

  /**
   * Log a debug message
   */
  debug(message: string, meta?: Record<string, any>): void {
    this.log('debug', message, meta);
  }

  /**
   * Log HTTP request
   */
  http(method: string, path: string, statusCode: number, duration: number): void {
    const meta = {
      method,
      path,
      statusCode,
      duration: `${duration}ms`,
    };

    if (statusCode >= 500) {
      this.error('HTTP Request Failed', meta);
    } else if (statusCode >= 400) {
      this.warn('HTTP Request Error', meta);
    } else {
      this.info('HTTP Request', meta);
    }
  }

  /**
   * Log database query (development only)
   */
  query(query: string, duration?: number): void {
    if (!isDevelopment) {
      return;
    }

    this.debug('Database Query', {
      query: query.substring(0, 200), // Limit query length
      duration: duration ? `${duration}ms` : undefined,
    });
  }
}

// Export singleton logger instance
export const logger = new Logger();

// Export logger for Express middleware
export const expressLogger = (req: any, res: any, next: any) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http(req.method, req.path, res.statusCode, duration);
  });

  next();
};

// Log startup information
if (isDevelopment) {
  logger.info('Logger initialized', {
    level: env.LOG_LEVEL,
    format: env.LOG_FORMAT,
    environment: env.NODE_ENV,
  });
}

// Production startup
if (isProduction) {
  logger.info('Application starting', {
    environment: env.NODE_ENV,
    port: env.PORT,
  });
}
