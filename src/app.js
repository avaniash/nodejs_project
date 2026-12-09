import fs from "node:fs";
import path from "node:path";
import express from "express";
import { query } from "./config/db.js";
import {
  securityHeaders,
  buildCorsMiddleware,
  apiLimiter,
  authLimiter,
} from "./middlewares/security.js";
import { requestLogger } from "./middlewares/requestLogger.js";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";

const app = express();
const APP_NAME = process.env.APP_NAME || "EventEase";
const publicDir = path.join(import.meta.dirname, "../public");
const indexHtmlPath = path.join(publicDir, "index.html");

// Trust the first reverse proxy (Render, Railway, Fly, Nginx) for accurate client IPs
app.set("trust proxy", 1);

// Security middleware: safe HTTP headers + CORS allowlist
app.use(securityHeaders);
app.use(buildCorsMiddleware());

// Parse JSON bodies up to 10kb to guard against oversized payload attacks
app.use(express.json({ limit: "10kb" }));

// Custom request logger
app.use(requestLogger);

// Serve built React frontend static files from public/
app.use(express.static(publicDir));

// Rate limiting on API endpoints
app.use("/api", apiLimiter);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    app: APP_NAME,
    message: "Welcome to EventEase API (Production Ready)",
  });
});

app.get("/health", async (req, res) => {
  try {
    await query("SELECT 1");
    res.status(200).json({
      success: true,
      status: "ok",
      database: "connected",
      nodeVersion: process.version,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      status: "degraded",
      database: "disconnected",
      error: process.env.NODE_ENV === "production" ? "Database unavailable" : err.message,
    });
  }
});

// Mount feature routers under /api/v1 (stricter rate limit on /auth)
app.use("/api/v1/auth", authLimiter, authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/registrations", registrationRoutes);

// SPA fallback for browser navigation routes (never catches /api/* or /health)
app.get(/^(?!\/api(?:\/|$)|\/health$).*/, (req, res, next) => {
  if (!fs.existsSync(indexHtmlPath)) {
    next();
    return;
  }
  res.sendFile(indexHtmlPath);
});

// 404 handler (runs when no route matched)
app.use(notFoundHandler);

// Global error-handling middleware (must stay last, with 4 arguments)
app.use(errorHandler);

export default app;
