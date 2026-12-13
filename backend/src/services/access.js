import { query } from '../db.js';
import { HttpError } from '../lib/http.js';

const RANK = { read: 1, write: 2, owner: 3 };

export const visibleTo = (n, alias = 'p') =>
  `(${alias}.is_public
    OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = ${alias}.id AND pm.user_id = $${n})
    OR (SELECT is_admin FROM users WHERE id = $${n}))`;

export async function projectAccess(user, projectId) {
  const { rows: [p] } = await query(
    `SELECT p.owner_id, p.is_public,
            EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = $2) AS is_member
       FROM projects p WHERE p.id = $1`, [projectId, user.id]);
  if (!p) throw new HttpError(404, 'Proyecto no encontrado');
  if (user.is_admin || p.owner_id === user.id) return 'owner';
  if (p.is_member) return 'write';
  if (p.is_public) return 'read';
  throw new HttpError(404, 'Proyecto no encontrado');
}

export async function requireProject(user, projectId, needed = 'read') {
  const level = await projectAccess(user, projectId);
  if (RANK[level] < RANK[needed]) {
    throw new HttpError(403, needed === 'owner'
      ? 'Solo el dueño del proyecto o un administrador puede hacer esto'
      : 'Solo los miembros del proyecto pueden editarlo');
  }
  return level;
}

export async function requireTask(user, taskId, needed = 'read') {
  const { rows: [task] } = await query('SELECT * FROM tasks WHERE id = $1', [taskId]);
  if (!task) throw new HttpError(404, 'Tarea no encontrada');
  return { task, level: await requireProject(user, task.project_id, needed) };
}

export async function requireColumn(user, columnId, needed = 'write') {
  const { rows: [col] } = await query('SELECT * FROM board_columns WHERE id = $1', [columnId]);
  if (!col) throw new HttpError(404, 'Columna no encontrada');
  await requireProject(user, col.project_id, needed);
  return col;
}
