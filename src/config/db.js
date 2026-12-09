import pg from "pg";

const { Pool } = pg;

/**
 * Ensure pg uses standard libpq semantics when Neon supplies ?sslmode=require
 * (avoids Windows root-CA chain lookup errors and pg v9 deprecation warnings).
 */
export function normalizeConnectionString(rawUrl) {
  if (!rawUrl) return rawUrl;
  if (rawUrl.includes("sslmode=require") && !rawUrl.includes("uselibpqcompat=")) {
    return rawUrl.replace("sslmode=require", "uselibpqcompat=true&sslmode=require");
  }
  return rawUrl;
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing in environment variables");
}

// Shared connection pool for application traffic (uses Neon pooled URL).
export const pool = new Pool({
  connectionString: normalizeConnectionString(process.env.DATABASE_URL),
  max: 10,
});

/**
 * Execute a parameterized SQL query using the shared pool.
 * Always use $1, $2 placeholders instead of string concatenation to prevent SQL injection.
 */
export function query(text, params = []) {
  return pool.query(text, params);
}
