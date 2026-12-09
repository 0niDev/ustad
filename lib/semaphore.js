import { AppError, MESSAGES } from './errors.js';

/**
 * Bounded concurrency. Callers wait at most `waitMs`; beyond that (or when the
 * queue itself is full) they get a friendly RATE_LIMIT instead of piling up.
 */
export function createSemaphore({ max, waitMs, maxQueue }) {
  let active = 0;
  const queue = [];

  const stats = () => ({ active, queued: queue.length, max });

  function next() {
    const waiter = queue.shift();
    if (waiter) waiter.release();
  }

  async function acquire() {
    if (active < max) {
      active += 1;
      return;
    }
    if (queue.length >= maxQueue) {
      throw new AppError('RATE_LIMIT', MESSAGES.RATE_LIMIT, { status: 429, retryAfterMs: 3000 });
    }
    await new Promise((resolve, reject) => {
      const waiter = {
        release: () => {
          clearTimeout(timer);
          resolve();
        },
      };
      const timer = setTimeout(() => {
        const index = queue.indexOf(waiter);
        if (index !== -1) queue.splice(index, 1);
        reject(new AppError('RATE_LIMIT', MESSAGES.RATE_LIMIT, { status: 429, retryAfterMs: 3000 }));
      }, waitMs);
      timer.unref?.();
      queue.push(waiter);
    });
    active += 1;
  }

  async function run(task) {
    await acquire();
    try {
      return await task();
    } finally {
      active -= 1;
      next();
    }
  }

  return { run, stats };
}
