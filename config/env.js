import dotenv from 'dotenv';

dotenv.config({ quiet: true });

function int(name, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const raw = process.env[name];
  const parsed = Number.parseInt(raw ?? '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function bool(name, fallback) {
  const raw = (process.env[name] ?? '').trim().toLowerCase();
  if (raw === '') return fallback;
  return raw === '1' || raw === 'true' || raw === 'yes';
}

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  isTest: process.env.NODE_ENV === 'test',
  get isDev() {
    return this.env === 'development';
  },
  port: int('PORT', 3000, { min: 1, max: 65535 }),

  geminiApiKey: (process.env.GEMINI_API_KEY ?? '').trim(),
  geminiModel: (process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite').trim(),
  geminiFallbackModel: (process.env.GEMINI_FALLBACK_MODEL ?? '').trim(),

  cacheTtlMs: int('CACHE_TTL_MS', 6 * 60 * 60 * 1000, { min: 1000 }),
  cacheMax: int('CACHE_MAX', 200, { min: 1 }),
  rateLimitPerMin: int('RATE_LIMIT_PER_MIN', 20, { min: 1 }),
  // Mutable so tests can exhaust the cap without reloading modules.
  dailyCap: int('DAILY_CAP', 400, { min: 0 }),
  maxConcurrency: int('MAX_CONCURRENCY', 3, { min: 1, max: 20 }),
  requestTimeoutMs: int('REQUEST_TIMEOUT_MS', 12000, { min: 1000 }),
  queueWaitMs: int('QUEUE_WAIT_MS', 10000, { min: 100 }),
  maxQueue: int('MAX_QUEUE', 40, { min: 1 }),
  warmCache: bool('WARM_CACHE', true),
  // Temporary: serve fixture content until the Gemini sections are wired.
  demoMode: bool('DEMO_MODE', false),
};

if (!config.geminiApiKey) {
  console.warn('[ustad] GEMINI_API_KEY is missing — AI endpoints will return a friendly UPSTREAM error.');
}
