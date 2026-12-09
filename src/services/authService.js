import bcrypt from "bcryptjs";
import { AppError } from "../utils/AppError.js";
import { signAccessToken } from "../utils/jwt.js";
import {
  findUserWithPasswordByEmail,
  findUserById,
  insertUser,
} from "../repositories/userRepository.js";

const SALT_ROUNDS = 10;

/**
 * Register a new user with a salted bcrypt password hash and return user + JWT.
 */
export async function registerUser({ name, email, password, role = "attendee" }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await insertUser({
    name,
    email,
    passwordHash,
    role,
  });

  const token = signAccessToken(user);
  return { user, token };
}

/**
 * Verify email + password against stored bcrypt hash and return user + JWT.
 */
export async function loginUser({ email, password }) {
  const record = await findUserWithPasswordByEmail(email);
  const passwordMatches = record
    ? await bcrypt.compare(password, record.password_hash)
    : false;

  // Return the same error whether email or password was wrong (prevents user enumeration)
  if (!record || !passwordMatches) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const user = {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    createdAt: record.created_at,
  };

  const token = signAccessToken(user);
  return { user, token };
}

/**
 * Load the currently authenticated user's profile.
 */
export async function getCurrentUser(userId) {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError("User account no longer exists", 404, "USER_NOT_FOUND");
  }
  return user;
}
