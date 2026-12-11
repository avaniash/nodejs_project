import bcrypt from "bcryptjs";
import { AppError } from "../utils/AppError.js";
import {
  signAccessToken,
  generateRefreshToken,
  hashToken,
} from "../utils/jwt.js";
import {
  findUserWithPasswordByEmail,
  findUserById,
  insertUser,
} from "../repositories/userRepository.js";
import {
  insertRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
} from "../repositories/refreshTokenRepository.js";

const SALT_ROUNDS = 10;

function getRefreshExpiryDate() {
  const days = Number(process.env.REFRESH_TOKEN_DAYS) || 7;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function issueSessionForUser(user) {
  const token = signAccessToken(user);
  const refreshToken = generateRefreshToken();

  await insertRefreshToken({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: getRefreshExpiryDate(),
  });

  return { user, token, refreshToken };
}

/**
 * Register a new user with a salted bcrypt password hash and return user + tokens.
 */
export async function registerUser({ name, email, password, role = "attendee" }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await insertUser({
    name,
    email,
    passwordHash,
    role,
  });

  return issueSessionForUser(user);
}

/**
 * Verify email + password against stored bcrypt hash and return user + tokens.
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

  return issueSessionForUser(user);
}

/**
 * Rotate a refresh token and return a fresh access token + new refresh token.
 */
export async function refreshAuthSession(rawRefreshToken) {
  const nextRefreshToken = generateRefreshToken();
  const user = await rotateRefreshToken({
    currentTokenHash: hashToken(rawRefreshToken),
    newTokenHash: hashToken(nextRefreshToken),
    newExpiresAt: getRefreshExpiryDate(),
  });

  const token = signAccessToken(user);
  return { user, token, refreshToken: nextRefreshToken };
}

/**
 * Revoke a refresh token when the user logs out.
 */
export async function logoutAuthSession(rawRefreshToken) {
  await revokeRefreshToken(hashToken(rawRefreshToken));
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
