import { AppError, MESSAGES } from './errors.js';

export function ok(res, data, meta = {}) {
  res.status(200).json({ ok: true, data, meta });
}

export function notFound(req, res) {
  res.status(404).json({
    ok: false,
    code: 'NOT_FOUND',
    message: 'That page or endpoint does not exist.',
  });
}

// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity.
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    if (err.retryAfterMs > 0) {
      res.set('Retry-After', String(Math.ceil(err.retryAfterMs / 1000)));
    }
    if (err.code === 'RATE_LIMIT' || err.code === 'QUOTA') {
      res.set('Cache-Control', 'no-store');
    }
    return res.status(err.status).json({
      ok: false,
      code: err.code,
      message: err.message,
      ...(err.retryAfterMs ? { retryAfterMs: err.retryAfterMs } : {}),
    });
  }

  // Body-parser: malformed JSON or the 64kb limit was exceeded.
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, code: 'INVALID_INPUT', message: 'That request body was not valid JSON.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(400).json({ ok: false, code: 'INVALID_INPUT', message: 'That request was too large.' });
  }

  console.error('[ustad] unhandled error:', err);
  return res.status(502).json({ ok: false, code: 'UPSTREAM', message: MESSAGES.UPSTREAM });
}
