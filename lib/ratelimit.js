import { config } from '../config/env.js';

/**
 * Two independent guards:
 *  - per-IP fixed window, protects against one client hammering the API
 *  - global daily cap on real Gemini calls, protects the quota when many
 *    judges share one IP or one demo machine
 */
const WINDOW_MS = 60_000;
const buckets = new Map(); // ip -> { count, resetAt }
let dailyDate = utcDay();
let dailyUsed = 0;

function utcDay() {
  return new Date().toISOString().slice(0, 10);
}

function rollDay() {
  const today = utcDay();
  if (today !== dailyDate) {
    dailyDate = today;
    dailyUsed = 0;
  }
}

function sweepBuckets(now) {
  if (buckets.size < 5000) return;
  for (const [ip, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(ip);
  }
}

/** Returns { allowed, retryAfterMs, remaining }. Does not count a call. */
export function checkIp(ip) {
  const now = Date.now();
  sweepBuckets(now);
  const bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterMs: 0, remaining: config.rateLimitPerMin - 1 };
  }
  bucket.count += 1;
  if (bucket.count > config.rateLimitPerMin) {
    return { allowed: false, retryAfterMs: Math.max(bucket.resetAt - now, 0), remaining: 0 };
  }
  return { allowed: true, retryAfterMs: 0, remaining: config.rateLimitPerMin - bucket.count };
}

/** Reserve one Gemini call from today's budget. False when the cap is spent. */
export function spendDaily() {
  rollDay();
  if (dailyUsed >= config.dailyCap) return false;
  dailyUsed += 1;
  return true;
}

export function dailySnapshot() {
  rollDay();
  return { used: dailyUsed, cap: config.dailyCap, date: dailyDate };
}

/** Refund a reserved call that never reached Gemini (e.g. queue rejection). */
export function refundDaily(n = 1) {
  rollDay();
  dailyUsed = Math.max(0, dailyUsed - n);
}

export function reset() {
  buckets.clear();
  dailyUsed = 0;
  dailyDate = utcDay();
}
