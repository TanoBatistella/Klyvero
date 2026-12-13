import { Router } from 'express';
import { query } from '../db.js';
import { wrap, HttpError } from '../lib/http.js';
import * as v from '../lib/validate.js';
import { hashPassword } from '../lib/passwords.js';
import { USER_COLS, requireAdmin } from '../middleware/auth.js';

const r = Router();

function uniqueError(e) {
  if (e.code === '23505') {
    throw new HttpError(409, e.constraint?.includes('username') ? 'Ese nombre de usuario ya está en uso' : 'Ese email ya está en uso');
  }
  throw e;
}

const getUser = async (id) => (await query(`SELECT ${USER_COLS} FROM users u WHERE id = $1`, [id])).rows[0];

r.get('/', wrap(async (_req, res) => {
  const { rows } = await query(`
    SELECT ${USER_COLS},
      count(*) FILTER (WHERE t.id IS NOT NULL AND NOT bc.is_done)::int AS open_tasks,
      count(*) FILTER (WHERE bc.is_done)::int AS done_tasks
    FROM users u
    LEFT JOIN task_assignees ta ON ta.user_id = u.id
    LEFT JOIN tasks t ON t.id = ta.task_id
    LEFT JOIN board_columns bc ON bc.id = t.column_id
    GROUP BY u.id ORDER BY u.name`);
  res.json(rows);
}));

r.post('/', requireAdmin, wrap(async (req, res) => {
  const b = req.body;
  const { rows: [row] } = await query(
    `INSERT INTO users (name, username, email, password_hash, role, color, is_admin)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [
      v.text(b.name, 'nombre', 120), v.username(b.username), v.email(b.email),
      await hashPassword(v.password(b.password)), b.role?.trim()?.slice(0, 80) || 'Miembro',
      b.color ? v.color(b.color) : '#5b7fa6', !!b.is_admin,
    ],
  ).catch(uniqueError);
  res.status(201).json(await getUser(row.id));
}));

r.patch('/:id', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  const isSelf = id === req.user.id;
  if (!isSelf && !req.user.is_admin) throw new HttpError(403, 'No podés editar a otro usuario');
  const b = req.body;

  const sets = [];
  const params = [id];
  const set = (col, val) => { params.push(val); sets.push(`${col} = $${params.length}`); };
  if (b.name !== undefined) set('name', v.text(b.name, 'nombre', 120));
  if (b.username !== undefined) set('username', v.username(b.username));
  if (b.email !== undefined) set('email', v.email(b.email));
  if (b.role !== undefined) set('role', String(b.role).trim().slice(0, 80) || 'Miembro');
  if (b.color !== undefined) set('color', v.color(b.color));
  if (b.password !== undefined) {
    if (isSelf) throw new HttpError(400, 'Para cambiar tu contraseña usá la sección de Ajustes');
    set('password_hash', await hashPassword(v.password(b.password)));
  }
  if (b.is_admin !== undefined) {
    if (!req.user.is_admin) throw new HttpError(403, 'Solo un administrador puede cambiar permisos');
    if (isSelf && !b.is_admin) throw new HttpError(400, 'No podés quitarte el rol de administrador a vos mismo');
    set('is_admin', !!b.is_admin);
  }
  if (!sets.length) throw new HttpError(400, 'No hay cambios');

  const { rowCount } = await query(`UPDATE users SET ${sets.join(', ')} WHERE id = $1`, params).catch(uniqueError);
  if (!rowCount) throw new HttpError(404, 'Usuario no encontrado');
  if (b.password !== undefined) await query('DELETE FROM sessions WHERE user_id = $1', [id]);
  res.json(await getUser(id));
}));

r.delete('/:id', requireAdmin, wrap(async (req, res) => {
  const id = v.id(req.params.id);
  if (id === req.user.id) throw new HttpError(400, 'No podés eliminar tu propio usuario');
  await query('DELETE FROM users WHERE id = $1', [id]);
  res.status(204).end();
}));

export default r;
