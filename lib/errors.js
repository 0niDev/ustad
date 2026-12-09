/**
 * One error type for the whole server. Every AppError carries a stable `code`
 * the frontend can switch on and a message that is safe to show a student.
 */
export class AppError extends Error {
  constructor(code, message, { status = 400, retryAfterMs = 0, cause } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

export const STATUS = {
  INVALID_INPUT: 400,
  RATE_LIMIT: 429,
  QUOTA: 429,
  UPSTREAM: 502,
  PARSE: 502,
  SIMULTANEOUS: 429,
  BLOCKED: 422,
};

export const MESSAGES = {
  INVALID_INPUT: 'That request looked off. Check the topic and the options, then try again.',
  RATE_LIMIT: 'Give it a few seconds — try again.',
  QUOTA: "We've hit today's lesson limit. Try one of the ready-made topics below.",
  UPSTREAM: 'The tutor is thinking too hard. One more try?',
  PARSE: "The tutor's answer came back jumbled. One more try?",
  BLOCKED:
    "I can't help with that one. Try a school or study topic instead. If you are upset or in trouble, please talk to a trusted adult.",
};

export const invalidInput = (message = MESSAGES.INVALID_INPUT) =>
  new AppError('INVALID_INPUT', message, { status: 400 });
export const rateLimit = (retryAfterMs = 5000) =>
  new AppError('RATE_LIMIT', MESSAGES.RATE_LIMIT, { status: 429, retryAfterMs });
export const quota = () => new AppError('QUOTA', MESSAGES.QUOTA, { status: 429 });
export const upstream = (cause) =>
  new AppError('UPSTREAM', MESSAGES.UPSTREAM, { status: 502, cause });
export const parseError = (cause) =>
  new AppError('PARSE', MESSAGES.PARSE, { status: 502, cause });
export const timeout = (cause) =>
  new AppError('UPSTREAM', MESSAGES.UPSTREAM, { status: 504, cause });
export const blocked = () => new AppError('BLOCKED', MESSAGES.BLOCKED, { status: 422 });
