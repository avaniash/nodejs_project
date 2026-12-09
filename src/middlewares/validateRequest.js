import { AppError } from "../utils/AppError.js";

function formatZodIssues(issues) {
  return issues
    .map((issue) =>
      issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message
    )
    .join("; ");
}

/**
 * Validate req.body against a Zod schema and attach the sanitized data.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      throw new AppError(
        "Request body must be a JSON object (set Content-Type: application/json)",
        400,
        "VALIDATION_ERROR"
      );
    }

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        formatZodIssues(parsed.error.issues),
        400,
        "VALIDATION_ERROR"
      );
    }

    req.body = parsed.data;
    next();
  };
}

/**
 * Validate req.query against a Zod schema and store on req.validatedQuery
 * (Express 5 makes req.query a read-only getter).
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(
        formatZodIssues(parsed.error.issues),
        400,
        "VALIDATION_ERROR"
      );
    }

    req.validatedQuery = parsed.data;
    next();
  };
}
