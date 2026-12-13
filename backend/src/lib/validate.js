import { HttpError } from './http.js';

export const PRIORITIES = ['low', 'medium', 'high'];
export const PRIORITY_LABEL = { low: 'Baja', medium: 'Media', high: 'Alta' };

export function text(value, field, max) {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `El campo "${field}" es obligatorio`);
  const v = value.trim();
  if (max && v.length > max) throw new HttpError(400, `El campo "${field}" admite hasta ${max} caracteres`);
  return v;
}

export function id(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, 'ID inválido');
  return n;
}

export function ids(list, field = 'IDs') {
  if (!Array.isArray(list)) throw new HttpError(400, `${field} inválidos`);
  return [...new Set(list.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
}

export function date(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) {
    throw new HttpError(400, 'Fecha inválida');
  }
  return v;
}

export function tags(list) {
  if (!Array.isArray(list)) throw new HttpError(400, 'Etiquetas inválidas');
  return [...new Set(list.map((t) => String(t).trim().slice(0, 30)).filter(Boolean))].slice(0, 12);
}

export function priority(p) {
  if (!PRIORITIES.includes(p)) throw new HttpError(400, 'Prioridad inválida');
  return p;
}

export function color(c) {
  if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) throw new HttpError(400, 'Color inválido');
  return c;
}

const USERNAME_RE = /^[a-z0-9._-]{3,40}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function username(v) {
  const u = text(v, 'usuario').toLowerCase();
  if (!USERNAME_RE.test(u)) throw new HttpError(400, 'El usuario debe tener 3 a 40 caracteres: letras, números, punto, guion o guion bajo');
  return u;
}

export function email(v) {
  const e = text(v, 'email').toLowerCase();
  if (!EMAIL_RE.test(e)) throw new HttpError(400, 'Email inválido');
  return e;
}

export function password(pw) {
  if (typeof pw !== 'string' || pw.length < 6) throw new HttpError(400, 'La contraseña debe tener al menos 6 caracteres');
  if (pw.length > 200) throw new HttpError(400, 'La contraseña es demasiado larga');
  return pw;
}
