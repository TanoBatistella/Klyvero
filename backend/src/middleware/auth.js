import crypto from 'node:crypto';
import { query } from '../db.js';
import { config } from '../config.js';
import { HttpError } from '../lib/http.js';
import { sha256 } from '../lib/passwords.js';

export const USER_COLS = 'u.id, u.name, u.username, u.email, u.role, u.color, u.is_admin, u.created_at';

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), userId, config.sessionDays],
  );
  query('DELETE FROM sessions WHERE expires_at < now()').catch(() => {});
  return token;
}

export const destroySession = (token) => query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);

const bearer = (req) => req.headers.authorization?.match(/^Bearer\s+([a-f0-9]{64})$/i)?.[1];

export async function requireAuth(req, _res, next) {
  try {
    const token = bearer(req);
    if (!token) throw new HttpError(401, 'Sesión requerida');
    const { rows } = await query(
      `SELECT ${USER_COLS} FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [sha256(token)],
    );
    if (!rows[0]) throw new HttpError(401, 'La sesión expiró, volvé a ingresar');
    req.user = rows[0];
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user?.is_admin) return next(new HttpError(403, 'Solo un administrador puede hacer esto'));
  next();
}
