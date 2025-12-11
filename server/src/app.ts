import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import routes from "./routes";
import { initializeFirebaseAdmin } from "./config/firebase";
import { env } from "./config/environment";

const app: Application = express();

initializeFirebaseAdmin();

app.use(helmet());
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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api", routes);

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

export default app;
