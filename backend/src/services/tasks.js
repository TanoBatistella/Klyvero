import { query } from '../db.js';
import { HttpError } from '../lib/http.js';

export const TASK_SELECT = `
  SELECT t.*,
         p.name  AS project_name,
         p.color AS project_color,
         bc.name AS column_name,
         bc.is_done,
         COALESCE(
           json_agg(json_build_object('id', u.id, 'name', u.name, 'color', u.color) ORDER BY u.name)
             FILTER (WHERE u.id IS NOT NULL), '[]'
         ) AS assignees,
         (SELECT count(*)::int FROM comments c WHERE c.task_id = t.id) AS comment_count,
         (SELECT count(*)::int FROM checklist_items ci WHERE ci.task_id = t.id) AS checklist_total,
         (SELECT count(*)::int FROM checklist_items ci WHERE ci.task_id = t.id AND ci.done) AS checklist_done
    FROM tasks t
    JOIN projects p       ON p.id  = t.project_id
    JOIN board_columns bc ON bc.id = t.column_id
    LEFT JOIN task_assignees ta ON ta.task_id = t.id
    LEFT JOIN users u           ON u.id = ta.user_id`;

export const TASK_GROUP = ' GROUP BY t.id, p.name, p.color, bc.name, bc.is_done ';

export async function getTask(id) {
  const { rows } = await query(`${TASK_SELECT} WHERE t.id = $1 ${TASK_GROUP}`, [id]);
  return rows[0];
}

export const logActivity = (db, taskId, userId, message) =>
  db.query('INSERT INTO task_activity (task_id, user_id, message) VALUES ($1,$2,$3)', [taskId, userId, message]);

export const touchTask = (db, taskId) => db.query('UPDATE tasks SET updated_at = now() WHERE id = $1', [taskId]);

export async function setAssignees(db, taskId, userIds) {
  await db.query('DELETE FROM task_assignees WHERE task_id = $1', [taskId]);
  await db.query(
    `INSERT INTO task_assignees (task_id, user_id)
     SELECT $1, u.id FROM users u WHERE u.id = ANY($2::int[]) ON CONFLICT DO NOTHING`,
    [taskId, userIds],
  );
}

export async function moveTask(db, taskId, columnId, position, userId) {
  const { rows: [task] } = await db.query('SELECT * FROM tasks WHERE id = $1 FOR UPDATE', [taskId]);
  const { rows: [col] } = await db.query('SELECT project_id, name FROM board_columns WHERE id = $1', [columnId]);
  if (!col || col.project_id !== task.project_id) throw new HttpError(400, 'Columna inválida');

  const { rows: siblings } = await db.query(
    'SELECT id FROM tasks WHERE column_id = $1 AND id <> $2 ORDER BY position, id', [columnId, taskId]);
  const order = siblings.map((s) => s.id);
  order.splice(Math.min(Math.max(0, position), order.length), 0, taskId);
  await db.query(
    `UPDATE tasks t SET position = o.pos - 1, column_id = $2
       FROM unnest($1::int[]) WITH ORDINALITY AS o(id, pos) WHERE t.id = o.id`,
    [order, columnId]);

  if (task.column_id !== columnId) {
    await db.query(
      `UPDATE tasks t SET position = o.pos - 1 FROM (
         SELECT id, row_number() OVER (ORDER BY position, id) AS pos FROM tasks WHERE column_id = $1
       ) o WHERE t.id = o.id`, [task.column_id]);
    const { rows: [from] } = await db.query('SELECT name FROM board_columns WHERE id = $1', [task.column_id]);
    await touchTask(db, taskId);
    await logActivity(db, taskId, userId, `movió la tarea de "${from.name}" a "${col.name}"`);
  }
}

export function humanDate(d) {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
}
