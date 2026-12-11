import { pool, query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

/**
 * Store a new hashed refresh token for a user.
 */
export async function insertRefreshToken({ userId, tokenHash, expiresAt }) {
  await query(
    `
    INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
    VALUES ($1, $2, $3)
    `,
    [userId, tokenHash, expiresAt]
  );
}

/**
 * Validate a refresh token, detect token reuse, revoke the old token,
 * and issue a replacement token inside a single PostgreSQL transaction.
 */
export async function rotateRefreshToken({
  currentTokenHash,
  newTokenHash,
  newExpiresAt,
}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
      SELECT
        rt.id AS token_id,
        rt.user_id,
        rt.expires_at,
        rt.revoked_at,
        u.name,
        u.email,
        u.role,
        u.created_at
      FROM refresh_tokens rt
      JOIN users u ON u.id = rt.user_id
      WHERE rt.token_hash = $1
      FOR UPDATE OF rt
      `,
      [currentTokenHash]
    );

    if (result.rowCount === 0) {
      throw new AppError("Invalid refresh token", 401, "INVALID_REFRESH_TOKEN");
    }

    const row = result.rows[0];

    // If a revoked refresh token is replayed, revoke all active tokens for that user
    if (row.revoked_at !== null) {
      await client.query(
        "UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL",
        [row.user_id]
      );
      await client.query("COMMIT");
      throw new AppError(
        "Refresh token reuse detected. Please log in again.",
        401,
        "REFRESH_TOKEN_REUSED"
      );
    }

    if (new Date(row.expires_at) <= new Date()) {
      await client.query(
        "UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1",
        [row.token_id]
      );
      await client.query("COMMIT");
      throw new AppError("Refresh token expired", 401, "REFRESH_TOKEN_EXPIRED");
    }

    // Rotate: mark old token revoked and insert new one
    await client.query(
      "UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1",
      [row.token_id]
    );
    await client.query(
      `
      INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
      VALUES ($1, $2, $3)
      `,
      [row.user_id, newTokenHash, newExpiresAt]
    );

    await client.query("COMMIT");

    return {
      id: row.user_id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.created_at,
    };
  } catch (err) {
    if (err.code !== "REFRESH_TOKEN_REUSED" && err.code !== "REFRESH_TOKEN_EXPIRED") {
      await client.query("ROLLBACK").catch(() => {});
    }
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Revoke a refresh token on logout (idempotent).
 */
export async function revokeRefreshToken(tokenHash) {
  await query(
    `
    UPDATE refresh_tokens
    SET revoked_at = NOW()
    WHERE token_hash = $1 AND revoked_at IS NULL
    `,
    [tokenHash]
  );
}
