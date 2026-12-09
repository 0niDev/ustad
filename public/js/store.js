/**
 * Tiny persistence helper. localStorage is per-origin (host + PORT), so when the dev server comes
 * back on another port, or a browser clears it, saved progress vanished. Cookies ignore the port,
 * so small values are mirrored into a cookie and restored from it when localStorage is empty.
 */
const MAX_COOKIE = 3500;
const YEAR = 60 * 60 * 24 * 365;

const getCookie = (key) => {
  try {
    const hit = document.cookie.split('; ').find((c) => c.startsWith(`${key}=`));
    return hit ? decodeURIComponent(hit.slice(key.length + 1)) : null;
  } catch {
    return null;
  }
};

const setCookie = (key, text) => {
  try {
    if (text.length > MAX_COOKIE) return;
    document.cookie = `${key}=${encodeURIComponent(text)}; path=/; max-age=${YEAR}; SameSite=Lax`;
  } catch {
    /* cookies blocked */
  }
};

export function readRaw(key) {
  try {
    const v = localStorage.getItem(key);
    if (v !== null) return v;
  } catch {
    /* blocked */
  }
  const fromCookie = getCookie(key);
  if (fromCookie !== null) {
    try {
      localStorage.setItem(key, fromCookie); // heal localStorage for next time
    } catch {
      /* blocked */
    }
  }
  return fromCookie;
}

export function writeRaw(key, text, { mirror = true } = {}) {
  try {
    localStorage.setItem(key, text);
  } catch {
    /* full or blocked */
  }
  if (mirror) setCookie(key, text);
}

export function readJSON(key, fallback, opts) {
  try {
    const raw = readRaw(key, opts);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const writeJSON = (key, value, opts) => writeRaw(key, JSON.stringify(value), opts);
