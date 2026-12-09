import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";

/**
 * Build CORS options from CORS_ORIGIN env var (comma-separated origins or "*").
 */
export function buildCorsMiddleware() {
  const rawOrigin = process.env.CORS_ORIGIN || "*";
  if (rawOrigin === "*") {
    return cors();
  }

  const allowedOrigins = rawOrigin
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  return cors({
    origin(origin, callback) {
      // Allow server-to-server / Postman requests with no Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
  });
}

export const securityHeaders = helmet();

// General API rate limiter: 100 requests per 15 minutes per IP
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests, please try again later.",
    },
  },
});

// Stricter rate limiter on /auth to slow down brute-force login attempts
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "AUTH_RATE_LIMIT_EXCEEDED",
      message: "Too many authentication attempts, please try again later.",
    },
  },
});
