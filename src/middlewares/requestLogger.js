import { logRequest } from "../utils/logger.js";

/**
 * Express middleware that logs every incoming request, then passes control to next().
 */
export function requestLogger(req, res, next) {
  void logRequest(req.method, req.originalUrl);
  next();
}
