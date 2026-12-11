import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { AppError } from "./AppError.js";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in environment variables");
  }
  return secret;
}

/**
 * Create a short-lived signed JWT access token for an authenticated user.
 */
export function signAccessToken(user) {
  const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn }
  );
}

/**
 * Verify a JWT access token and return its decoded payload, or throw 401.
 */
export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    throw new AppError("Invalid or expired token", 401, "INVALID_TOKEN");
  }
}

/**
 * Generate a cryptographically random opaque refresh token.
 */
export function generateRefreshToken() {
  return crypto.randomBytes(48).toString("hex");
}

/**
 * Hash a refresh token with SHA-256 before storing or querying in PostgreSQL.
 */
export function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
