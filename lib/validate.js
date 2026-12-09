import { invalidInput } from './errors.js';

/**
 * Validates req.body and replaces it with the parsed value. Every problem the
 * model or student can send becomes one friendly INVALID_INPUT error, never a
 * zod dump.
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const issue = result.error.issues?.[0];
      const message = issue?.message && issue.message !== 'Invalid input' ? issue.message : undefined;
      return next(invalidInput(message));
    }
    req.body = result.data;
    return next();
  };
}
