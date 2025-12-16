import * as Sentry from "@sentry/node";
import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import path from "path";
import session from "express-session";
import routes from "./routes";
import { initializeFirebaseAdmin } from "./config/firebase";
import { env } from "./config/environment";

// Security middleware
import { applySecurityHeaders } from "./middleware/security/securityHeaders.middleware";
import {
  csrfProtection,
  csrfTokenGenerator,
} from "./middleware/security/csrf.middleware";
import { generalRateLimiter } from "./middleware/security/rateLimit.middleware";
import { sanitizeAll } from "./middleware/security/inputSanitization.middleware";

// Performance middleware
import compressionMiddleware from "./middleware/performance/compression.middleware";

// Redis initialization
import { initializeRedis } from "./config/redis.config";

const app: Application = express();

// Initialize Sentry for error tracking (UC-133)
// Must be initialized after importing env to ensure .env is loaded
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 1.0,
    environment: process.env.NODE_ENV || "development",
  });
  console.log("✓ Sentry initialized for error tracking");
}

// Initialize Firebase Admin
initializeFirebaseAdmin();

// Initialize Redis (async - non-blocking)
initializeRedis().catch((err) => {
  console.error("Redis initialization failed:", err);
  console.log("Application will continue without caching");
});

/**
 * SECURITY MIDDLEWARE
 * Applied in order of importance
 */

// 1. Security headers (Helmet with enhanced config)
app.use(applySecurityHeaders);

// 2. CORS configuration
app.use(
  cors({
    origin: env.CORS_ORIGINS,
    credentials: true,
  })
);

// CRITICAL: Cookie parser must come BEFORE session middleware
// so that session can read the session cookie from req.cookies
app.use(cookieParser());

// Debug session configuration
console.log("[Session Config] Environment:", env.NODE_ENV);
console.log("[Session Config] SESSION_SECRET exists:", !!process.env.SESSION_SECRET);
console.log("[Session Config] Cookie settings:", {
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "lax"
});

app.use(
  session({
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: true, // Create session for CSRF token generation
    cookie: {
      httpOnly: true,
      secure: env.NODE_ENV === "production", // HTTPS only in production
      sameSite: env.NODE_ENV === "production" ? "none" : "lax", // Allow cross-origin in dev
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

// Debug middleware to log session state
app.use((req, res, next) => {
  console.log(`[Session Debug] ${req.method} ${req.path}`);
  console.log(`[Session Debug] Has session:`, !!req.session);
  console.log(`[Session Debug] Session ID:`, req.session?.id);
  console.log(`[Session Debug] Cookies:`, Object.keys(req.cookies || {}));
  console.log(`[Session Debug] Origin:`, req.headers.origin);
  next();
});

// 3. Compression for performance (before body parsing)
app.use(compressionMiddleware);

// 4. Rate limiting (prevent abuse)
// app.use(generalRateLimiter);

/**
 * BODY PARSING & LOGGING
 */

app.use(morgan("dev"));
// Skip JSON parsing for file upload routes
app.use((req, res, next) => {
  if (req.path.includes('/resume/parse')) {
    return next();
  }
  express.json()(req, res, next);
});
app.use(express.urlencoded({ extended: true }));
// cookieParser already initialized above before session middleware

/**
 * INPUT SANITIZATION
 * Applied after body parsing
 */

// Sanitize all user inputs (XSS prevention)
app.use(sanitizeAll);

/**
 * STATIC FILES
 */

// Serve static files from uploads directory
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

/**
 * CSRF PROTECTION
 */

// CSRF token endpoint (GET request to obtain token)
app.get("/api/csrf-token", csrfTokenGenerator);

// Apply CSRF protection to all API routes
// app.use("/api", csrfProtection);

/**
 * API ROUTES
 */

app.use("/api", routes);

/**
 * HEALTH CHECK
 */

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * ERROR HANDLERS
 */

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
// Global error handler with Sentry integration (UC-133)
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);

  // Don't leak error details in production
  const errorMessage =
    env.NODE_ENV === "production" ? "Internal server error" : err.message;

  // Capture exception in Sentry if configured
  if (process.env.SENTRY_DSN) {
    Sentry.captureException(err);
  }

  res.status(500).json({ error: errorMessage });
});

export default app;
