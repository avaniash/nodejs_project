import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

function mapPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

/**
 * Fetch user row including password_hash for login verification only.
 */
export async function findUserWithPasswordByEmail(email) {
  const result = await query(
    `
    SELECT id, name, email, password_hash, role, created_at
    FROM users
    WHERE LOWER(email) = LOWER($1)
    `,
    [email]
  );
  return result.rows[0] || null;
}

/**
 * Fetch safe public user fields (never password_hash) by ID.
 */
export async function findUserById(id) {
  const result = await query(
    `
    SELECT id, name, email, role, created_at
    FROM users
    WHERE id = $1
    `,
    [id]
  );
  return mapPublicUser(result.rows[0]);
}

/**
 * Create a new user row and handle duplicate email cleanly.
 */
export async function insertUser({ name, email, passwordHash, role }) {
  try {
    const result = await query(
      `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, LOWER($2), $3, $4)
      RETURNING id, name, email, role, created_at
      `,
      [name, email, passwordHash, role]
    );
    return mapPublicUser(result.rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      throw new AppError("An account with that email already exists", 409, "EMAIL_EXISTS");
    }
    throw err;
  }
}
