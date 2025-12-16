/**
 * Frontend Input Sanitization
 *
 * XSS protection utilities for client-side input sanitization.
 * Uses isomorphic-dompurify for safe HTML rendering.
 *
 * Usage:
 * - sanitizeHTML() for rich text content
 * - sanitizeInput() for plain text inputs
 * - sanitizeURL() for URL validation
 */

import DOMPurify from 'isomorphic-dompurify';

/**
 * Sanitize HTML content to prevent XSS attacks
 */
export const sanitizeHTML = (dirty: string): string => {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'a', 'blockquote', 'code', 'pre', 'span', 'div',
    ],
    ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'class'],
    ALLOW_DATA_ATTR: false,
  });
};

/**
 * Sanitize plain text input (strips all HTML)
 */
export const sanitizeInput = (input: string): string => {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
};

/**
 * Sanitize and validate URL
 */
export const sanitizeURL = (url: string): string => {
  const sanitized = DOMPurify.sanitize(url, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });

  // Only allow http, https, and mailto protocols
  if (!/^(https?:\/\/|mailto:)/.test(sanitized)) {
    return '';
  }

  return sanitized;
};

/**
 * Sanitize object properties recursively
 */
export const sanitizeObject = <T extends Record<string, any>>(obj: T): T => {
  const sanitized: any = {};

  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const value = obj[key];

      if (typeof value === 'string') {
        sanitized[key] = sanitizeInput(value);
      } else if (Array.isArray(value)) {
        sanitized[key] = value.map((item: any) =>
          typeof item === 'string' ? sanitizeInput(item) : item
        );
      } else if (value !== null && typeof value === 'object') {
        sanitized[key] = sanitizeObject(value);
      } else {
        sanitized[key] = value;
      }
    }
  }

  return sanitized as T;
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone number (basic)
 */
export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^[\d\s\-\+\(\)]+$/;
  return phoneRegex.test(phone);
};

/**
 * Sanitize user-generated content for display
 */
export const sanitizeUserContent = (content: string, allowHTML: boolean = false): string => {
  if (allowHTML) {
    return sanitizeHTML(content);
  }
  return sanitizeInput(content);
};

/**
 * Get CSRF token from cookie
 */
export const getCSRFToken = (): string | null => {
  if (typeof document === 'undefined') return null;

  const match = document.cookie.match(/csrf-token=([^;]+)/);
  return match ? match[1] : null;
};

/**
 * Add CSRF token to fetch headers
 */
export const addCSRFHeader = (headers: HeadersInit = {}): HeadersInit => {
  const token = getCSRFToken();
  if (!token) return headers;

  return {
    ...headers,
    'x-csrf-token': token,
  };
};
