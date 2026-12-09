import { AppError } from "../utils/AppError.js";
import { verifyAccessToken } from "../utils/jwt.js";

/**
 * Authentication middleware: verifies "Authorization: Bearer <token>"
 * and attaches the verified user identity to req.user.
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError(
      "Authentication required. Provide Authorization: Bearer <token>",
      401,
      "MISSING_TOKEN"
    );
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyAccessToken(token);

  req.user = {
    id: Number(payload.sub),
    email: payload.email,
    role: payload.role,
  };

  next();
}

/**
 * Authorization middleware factory: checks whether req.user.role
 * is allowed to access this route.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError("Authentication required", 401, "MISSING_TOKEN");
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        `Forbidden: requires role ${allowedRoles.join(" or ")}`,
        403,
        "FORBIDDEN"
      );
    }
    next();
  };
}
