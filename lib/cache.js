import { config } from '../config/env.js';

/**
 * Tiny TTL cache: a Map with per-entry expiry, LRU eviction above `cacheMax`,
 * and an expired-entry sweep on write (no timers, no background loops).
 */
const store = new Map();
let hits = 0;
let misses = 0;
let evictions = 0;

function sweep(now) {
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) store.delete(key);
  }
}

function evictIfNeeded() {
  while (store.size > config.cacheMax) {
    // Map preserves insertion order; we re-insert on hit, so the first key is
    // the least recently used.
    const oldest = store.keys().next().value;
    store.delete(oldest);
    evictions += 1;
  }
}

export function get(key) {
  const entry = store.get(key);
  if (!entry) {
    misses += 1;
    return undefined;
  }
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    misses += 1;
    return undefined;
  }
  // Refresh recency.
  store.delete(key);
  store.set(key, entry);
  hits += 1;
  return entry.value;
}

export function has(key) {
  const entry = store.get(key);
  return Boolean(entry && entry.expiresAt > Date.now());
}

export function set(key, value, ttlMs = config.cacheTtlMs) {
  const now = Date.now();
  sweep(now);
  store.delete(key);
  store.set(key, { value, expiresAt: now + ttlMs, storedAt: now });
  evictIfNeeded();
  return value;
}

export function clear() {
  store.clear();
}

export function stats() {
  return {
    size: store.size,
    max: config.cacheMax,
    hits,
    misses,
    evictions,
    ttlHours: Math.round((config.cacheTtlMs / 3_600_000) * 10) / 10,
  };
}

export function resetStats() {
  hits = 0;
  misses = 0;
  evictions = 0;
}
