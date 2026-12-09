import { AppError } from "../utils/AppError.js";

/**
 * Catch-all middleware for unmatched routes; forwards a 404 AppError.
 */
export function notFoundHandler(req, res, next) {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404,
      "ROUTE_NOT_FOUND"
    )
  );
}

/**
 * Centralized 4-argument Express error handler.
 * Express routes any error passed to next(err) or thrown in handlers here.
 */
export function errorHandler(err, req, res, next) {
  // Handle invalid JSON sent by express.json()
  if (err.type === "entity.parse.failed") {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body contains malformed JSON",
      },
    });
    return;
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || "INTERNAL_ERROR";
  const message =
    statusCode >= 500 && process.env.NODE_ENV === "production"
      ? "Something went wrong on the server"
      : err.message;

  if (statusCode >= 500) {
    console.error("Unhandled server error:", err);
  }

  res.status(statusCode).json({
    success: false,
    error: { code, message },
  });
}
