import { HttpError } from './http.js';

export function createFailLimiter({ max = 8, windowMs = 15 * 60 * 1000 } = {}) {
  const fails = new Map();
  return {
    check(key) {
      const a = fails.get(key);
      if (a && a.until > Date.now() && a.count >= max) {
        throw new HttpError(429, 'Demasiados intentos fallidos. Probá de nuevo en unos minutos.');
      }
    },
    fail(key) {
      const a = fails.get(key);
      if (!a || a.until < Date.now()) fails.set(key, { count: 1, until: Date.now() + windowMs });
      else a.count += 1;
    },
    reset(key) {
      fails.delete(key);
    },
  };
}
