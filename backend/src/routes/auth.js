import { Router } from 'express';
import { query, runInSchema } from '../db.js';
import { config } from '../config.js';
import { createDemoSpace, dropDemoSpace } from '../services/demo.js';
import { wrap, HttpError } from '../lib/http.js';
import * as v from '../lib/validate.js';
import { hashPassword, verifyPassword, sha256 } from '../lib/passwords.js';
import { createFailLimiter } from '../lib/rateLimit.js';
import { USER_COLS, createSession, destroySession, requireAuth } from '../middleware/auth.js';

const r = Router();
const limiter = createFailLimiter();

r.post('/login', wrap(async (req, res) => {
  const login = v.text(req.body.username, 'usuario').toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const key = `${req.ip}|${login}`;
  limiter.check(key);

  const { rows: [user] } = await query(
    `SELECT ${USER_COLS}, u.password_hash FROM users u WHERE lower(u.username) = $1 OR lower(u.email) = $1`,
    [login],
  );
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    limiter.fail(key);
    throw new HttpError(401, 'Usuario o contraseña incorrectos');
  }
  limiter.reset(key);
  delete user.password_hash;
  if (!config.demoMode) return res.json({ token: await createSession(user.id), user });

  // Demo pública: cada ingreso arranca en una copia nueva y propia de los datos de ejemplo.
  const space = await createDemoSpace();
  const token = await runInSchema(space.schema, () => createSession(user.id));
  res.json({ token: `${space.id}.${token}`, user, demo: true });
}));

r.get('/me', requireAuth, (req, res) => res.json(req.user));

r.post('/logout', requireAuth, wrap(async (req, res) => {
  await destroySession(req.token);
  if (req.demoSpace) await dropDemoSpace(req.demoSpace);
  res.status(204).end();
}));

r.post('/password', requireAuth, wrap(async (req, res) => {
  const next = v.password(req.body.next);
  const { rows: [row] } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!(await verifyPassword(req.body.current ?? '', row.password_hash))) {
    throw new HttpError(400, 'La contraseña actual no es correcta');
  }
  await query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, await hashPassword(next)]);
  await query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [req.user.id, sha256(req.token)]);
  res.status(204).end();
}));

export default r;
