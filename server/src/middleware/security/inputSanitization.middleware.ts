/**
 * Input Sanitization Middleware
 *
 * Prevents XSS attacks by sanitizing user input in request bodies and query parameters.
 * Uses xss library to filter malicious HTML/JavaScript.
 *
 * Sanitizes:
 * - Request body fields
 * - Query parameters
 * - URL parameters
 */

import { Request, Response, NextFunction } from 'express';
import xss from 'xss';
import { sanitizationConfig } from '../../config/security.config';

/**
 * Recursively sanitize an object's values
 */
const sanitizeValue = (value: any): any => {
  if (typeof value === 'string') {
    // Apply XSS filter to string values
    return xss(value, sanitizationConfig.xss);
  }

  if (Array.isArray(value)) {
    // Recursively sanitize array elements
    return value.map(sanitizeValue);
  }

  if (value !== null && typeof value === 'object') {
    // Recursively sanitize object properties
    const sanitized: any = {};
    for (const key in value) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        sanitized[key] = sanitizeValue(value[key]);
      }
    }
    return sanitized;
  }

  // Return non-string values unchanged
  return value;
};

/**
 * Middleware to sanitize request body
 */
export const sanitizeBody = (req: Request, res: Response, next: NextFunction) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  next();
};

/**
 * Middleware to sanitize query parameters
 */
export const sanitizeQuery = (req: Request, res: Response, next: NextFunction) => {
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  next();
};

/**
 * Middleware to sanitize URL parameters
 */
export const sanitizeParams = (req: Request, res: Response, next: NextFunction) => {
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
};

/**
 * Combined sanitization middleware
 * Sanitizes body, query, and params in one pass
 */
export const sanitizeAll = (req: Request, res: Response, next: NextFunction) => {
  // Sanitize body
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }

  // Sanitize query
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }

  // Sanitize params
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }

  next();
};

/**
 * Validate and sanitize specific fields
 */
export const sanitizeFields = (fields: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.body && typeof req.body === 'object') {
      fields.forEach((field) => {
        if (req.body[field]) {
          req.body[field] = xss(req.body[field], sanitizationConfig.xss);
        }
      });
    }
    next();
  };
};

/**
 * Validate SQL injection patterns
 * Additional layer of protection beyond parameterized queries
 */
export const preventSQLInjection = (req: Request, res: Response, next: NextFunction) => {
  const sqlInjectionPattern = /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|DECLARE)\b)|(-{2})|(\*\/)|(\bOR\b.*=.*)|(\bAND\b.*=.*)/gi;

  const checkValue = (value: any): boolean => {
    if (typeof value === 'string' && sqlInjectionPattern.test(value)) {
      return true;
    }
    if (Array.isArray(value)) {
      return value.some(checkValue);
    }
    if (value !== null && typeof value === 'object') {
      return Object.values(value).some(checkValue);
    }
    return false;
  };

  // Check body
  if (req.body && checkValue(req.body)) {
    return res.status(400).json({
      error: 'Invalid input detected',
      message: 'Request contains potentially malicious content',
    });
  }

  // Check query
  if (req.query && checkValue(req.query)) {
    return res.status(400).json({
      error: 'Invalid input detected',
      message: 'Request contains potentially malicious content',
    });
  }

  // Check params
  if (req.params && checkValue(req.params)) {
    return res.status(400).json({
      error: 'Invalid input detected',
      message: 'Request contains potentially malicious content',
    });
  }

  next();
};
