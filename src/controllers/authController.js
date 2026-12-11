import {
  registerUser,
  loginUser,
  refreshAuthSession,
  logoutAuthSession,
  getCurrentUser,
} from "../services/authService.js";

/**
 * POST /api/v1/auth/register
 */
export async function register(req, res) {
  const result = await registerUser(req.body);
  res.status(201).json({ success: true, data: result });
}

/**
 * POST /api/v1/auth/login
 */
export async function login(req, res) {
  const result = await loginUser(req.body);
  res.status(200).json({ success: true, data: result });
}

/**
 * POST /api/v1/auth/refresh
 */
export async function refresh(req, res) {
  const result = await refreshAuthSession(req.body.refreshToken);
  res.status(200).json({ success: true, data: result });
}

/**
 * POST /api/v1/auth/logout
 */
export async function logout(req, res) {
  await logoutAuthSession(req.body.refreshToken);
  res.status(200).json({ success: true, message: "Logged out successfully" });
}

/**
 * GET /api/v1/auth/me (protected)
 */
export async function me(req, res) {
  const user = await getCurrentUser(req.user.id);
  res.status(200).json({ success: true, data: user });
}
