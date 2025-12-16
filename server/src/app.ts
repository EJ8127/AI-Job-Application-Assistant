import * as Sentry from "@sentry/node";
import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import path from "path";
import routes from "./routes";
import { initializeFirebaseAdmin } from "./config/firebase";
import { env } from "./config/environment";

const app: Application = express();

// Initialize Sentry for error tracking (UC-133)
// Must be initialized after importing env to ensure .env is loaded
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 1.0,
    environment: process.env.NODE_ENV || 'development',
  });
  console.log('✓ Sentry initialized for error tracking');
}

initializeFirebaseAdmin();

// Configure helmet to allow cross-origin resource sharing for uploaded images
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));
app.use(
  cors({
    origin: env.CORS_ORIGINS,
    credentials: true,
  })
);

// app.use(cors({
//   origin: [
//     'http://localhost:3000',
//     'http://localhost:3001', // if anyone uses different port
//     // Add any other origins your groupmates might use
//   ],
//   credentials: true, // This is CRITICAL - allows cookies
//   optionsSuccessStatus: 200
// }));

app.use(morgan("dev"));
// Skip JSON parsing for file upload routes
app.use((req, res, next) => {
  if (req.path.includes('/resume/parse')) {
    return next();
  }
  express.json()(req, res, next);
});
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static files from uploads directory
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.use("/api", routes);

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler with Sentry integration (UC-133)
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);

  // Capture exception in Sentry if configured
  if (process.env.SENTRY_DSN) {
    Sentry.captureException(err);
  }

  res.status(500).json({ error: "Internal server error" });
});

export default app;
