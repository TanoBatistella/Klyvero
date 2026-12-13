import { config } from '../config.js';
import { HttpError } from '../lib/http.js';

const MESSAGE = 'En la demo pública no se pueden cambiar contraseñas ni eliminar usuarios';

export function demoGuard(req, _res, next) {
  if (!config.demoMode) return next();
  const isPasswordChange = req.method === 'POST' && req.path === '/auth/password';
  const isUserPassword = req.method === 'PATCH' && req.path.startsWith('/users/') && req.body?.password !== undefined;
  const isUserDelete = req.method === 'DELETE' && req.path.startsWith('/users/');
  if (isPasswordChange || isUserPassword || isUserDelete) return next(new HttpError(403, MESSAGE));
  return next();
}
