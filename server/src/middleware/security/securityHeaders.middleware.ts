/**
 * Security Headers Middleware
 *
 * Enhanced Helmet.js configuration with comprehensive security headers.
 * Implements OWASP security best practices.
 *
 * Headers:
 * - Content-Security-Policy (CSP)
 * - Strict-Transport-Security (HSTS)
 * - X-Frame-Options
 * - X-Content-Type-Options
 * - Referrer-Policy
 * - Permissions-Policy
 */

import helmet from "helmet";
import {
  securityHeadersConfig,
  permissionsPolicyConfig,
} from "../../config/security.config";

/**
 * Enhanced security headers middleware
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: securityHeadersConfig.contentSecurityPolicy,
  hsts: securityHeadersConfig.hsts,
  crossOriginEmbedderPolicy: securityHeadersConfig.crossOriginEmbedderPolicy,
  crossOriginResourcePolicy: securityHeadersConfig.crossOriginResourcePolicy,
  frameguard: securityHeadersConfig.frameguard,
  noSniff: securityHeadersConfig.noSniff,
  referrerPolicy: securityHeadersConfig.referrerPolicy,
});

/**
 * Permissions-Policy header middleware
 * Separately configured as helmet doesn't fully support it yet
 */
export const permissionsPolicy = (req: any, res: any, next: any) => {
  const policies = Object.entries(permissionsPolicyConfig)
    .map(([feature, allowlist]) => {
      const allowlistStr =
        (allowlist as string[]).length > 0
          ? (allowlist as string[]).join(" ")
          : "()";
      return `${feature}=${allowlistStr}`;
    })
    .join(", ");

  res.setHeader("Permissions-Policy", policies);
  next();
};

/**
 * Additional security headers not covered by Helmet
 */
export const additionalSecurityHeaders = (req: any, res: any, next: any) => {
  // X-XSS-Protection (legacy, but still good for older browsers)
  res.setHeader("X-XSS-Protection", "1; mode=block");

  // X-Permitted-Cross-Domain-Policies
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");

  // Expect-CT (Certificate Transparency)
  res.setHeader("Expect-CT", "max-age=86400, enforce");

  next();
};

/**
 * Combined security headers middleware
 */
export const applySecurityHeaders = [
  securityHeaders,
  permissionsPolicy,
  additionalSecurityHeaders,
];
