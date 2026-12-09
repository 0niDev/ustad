/**
 * The only place in the browser that calls fetch. One retry for transient
 * failures, one error map so every view shows the same friendly copy.
 */

export const FRIENDLY = {
  RATE_LIMIT: 'Give it a few seconds — try again.',
  QUOTA: "We've hit today's limit. Try one of the ready-made topics below.",
  UPSTREAM: 'The tutor is thinking too hard. One more try?',
  PARSE: "The tutor's answer came back jumbled. One more try?",
  INVALID_INPUT: 'Check the topic and the options, then try again.',
  NOT_FOUND: 'That did not come back. One more try?',
  BLOCKED: "I can't help with that one. Try a school or study topic instead.",
  NETWORK: 'The signal dropped. Check your connection, or start with a ready-made topic.',
};

export class ApiError extends Error {
  constructor(code, message, { status = 0, retryAfterMs = 0 } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, { method = 'GET', body, retry = true } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    if (retry) {
      await delay(600);
      return request(path, { method, body, retry: false });
    }
    throw new ApiError('UPSTREAM', FRIENDLY.NETWORK);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError('UPSTREAM', FRIENDLY.UPSTREAM, { status: response.status });
  }

  if (!response.ok || payload?.ok === false) {
    const code = payload?.code ?? 'UPSTREAM';
    const error = new ApiError(code, payload?.message || FRIENDLY[code] || FRIENDLY.UPSTREAM, {
      status: response.status,
      retryAfterMs: payload?.retryAfterMs ?? 0,
    });
    const transient = response.status === 502 || response.status === 504;
    if (retry && transient) {
      await delay(700);
      return request(path, { method, body, retry: false });
    }
    throw error;
  }

  return payload;
}

export const api = {
  presets: () => request('/api/presets'),
  health: () => request('/api/health'),
  lesson: (body) => request('/api/lesson', { method: 'POST', body }),
  quiz: (body) => request('/api/quiz', { method: 'POST', body }),
  chat: (body) => request('/api/chat', { method: 'POST', body }),
  coach: (body) => request('/api/coach', { method: 'POST', body }),
};
