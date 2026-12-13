import { Router } from 'express';
import { query, tx } from '../db.js';
import { wrap, HttpError } from '../lib/http.js';
import * as v from '../lib/validate.js';
import { visibleTo, requireProject, requireTask } from '../services/access.js';
import {
  TASK_SELECT, TASK_GROUP, getTask, logActivity, touchTask, setAssignees, moveTask, humanDate,
} from '../services/tasks.js';

const r = Router();

r.get('/', wrap(async (req, res) => {
  const params = [req.user.id];
  const where = [visibleTo(1)];
  const add = (sql, val) => { params.push(val); where.push(sql.replaceAll('?', `$${params.length}`)); };
  const { q, assignee, project_id, from, to, open } = req.query;
  if (q) add(`(t.title ILIKE ? OR t.description ILIKE ? OR array_to_string(t.tags, ' ') ILIKE ?)`, `%${String(q).slice(0, 100)}%`);
  if (assignee) add('EXISTS (SELECT 1 FROM task_assignees x WHERE x.task_id = t.id AND x.user_id = ?)', v.id(assignee));
  if (project_id) add('t.project_id = ?', v.id(project_id));
  if (from) add('t.due_date >= ?', v.date(from));
  if (to) add('t.due_date <= ?', v.date(to));
  if (open) where.push('NOT bc.is_done');
  const { rows } = await query(
    `${TASK_SELECT} WHERE ${where.join(' AND ')} ${TASK_GROUP} ORDER BY t.due_date NULLS LAST, t.id LIMIT 300`,
    params,
  );
  res.json(rows);
}));

r.get('/:id', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  const { level } = await requireTask(req.user, id, 'read');
  const [task, comments, checklist, activity] = await Promise.all([
    getTask(id),
    query(`SELECT c.*, u.name AS user_name, u.color AS user_color
             FROM comments c LEFT JOIN users u ON u.id = c.user_id
            WHERE c.task_id = $1 ORDER BY c.created_at, c.id`, [id]),
    query('SELECT * FROM checklist_items WHERE task_id = $1 ORDER BY position, id', [id]),
    query(`SELECT a.*, u.name AS user_name, u.color AS user_color
             FROM task_activity a LEFT JOIN users u ON u.id = a.user_id
            WHERE a.task_id = $1 ORDER BY a.created_at DESC, a.id DESC LIMIT 50`, [id]),
  ]);
  res.json({ ...task, comments: comments.rows, checklist: checklist.rows, activity: activity.rows, access: level });
}));

r.post('/', wrap(async (req, res) => {
  const b = req.body;
  const title = v.text(b.title, 'título', 200);
  const projectId = v.id(b.project_id);
  const columnId = v.id(b.column_id);
  const priority = v.priority(b.priority ?? 'medium');
  await requireProject(req.user, projectId, 'write');

  const id = await tx(async (db) => {
    const { rows: [col] } = await db.query('SELECT project_id FROM board_columns WHERE id = $1', [columnId]);
    if (col?.project_id !== projectId) throw new HttpError(400, 'Columna inválida para el proyecto');
    const { rows: [t] } = await db.query(
      `INSERT INTO tasks (project_id, column_id, title, description, priority, due_date, tags, created_by, position)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8, COALESCE((SELECT max(position) + 1 FROM tasks WHERE column_id = $2), 0))
       RETURNING id`,
      [projectId, columnId, title, String(b.description ?? ''), priority, v.date(b.due_date),
        v.tags(b.tags ?? []), req.user.id],
    );
    await setAssignees(db, t.id, v.ids(b.assignee_ids ?? [], 'Responsables'));
    await logActivity(db, t.id, req.user.id, 'creó la tarea');
    return t.id;
  });
  res.status(201).json(await getTask(id));
}));

r.patch('/:id', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  const { task: old } = await requireTask(req.user, id, 'write');
  const b = req.body;

  const next = {};
  if (b.title !== undefined) next.title = v.text(b.title, 'título', 200);
  if (b.description !== undefined) next.description = String(b.description);
  if (b.priority !== undefined) next.priority = v.priority(b.priority);
  if (b.due_date !== undefined) next.due_date = v.date(b.due_date);
  if (b.tags !== undefined) next.tags = v.tags(b.tags);
  const assigneeIds = b.assignee_ids !== undefined ? v.ids(b.assignee_ids, 'Responsables') : null;

  await tx(async (db) => {
    const log = (msg) => logActivity(db, id, req.user.id, msg);
    const changed = Object.keys(next).filter((k) => JSON.stringify(next[k]) !== JSON.stringify(old[k]));
    if (changed.length) {
      await db.query(
        `UPDATE tasks SET ${changed.map((k, i) => `${k} = $${i + 2}`).join(', ')}, updated_at = now() WHERE id = $1`,
        [id, ...changed.map((k) => next[k])],
      );
      if (changed.includes('title')) await log(`renombró la tarea a "${next.title}"`);
      if (changed.includes('description')) await log('actualizó la descripción');
      if (changed.includes('priority')) await log(`cambió la prioridad a ${v.PRIORITY_LABEL[next.priority]}`);
      if (changed.includes('due_date')) await log(next.due_date ? `fijó la fecha límite al ${humanDate(next.due_date)}` : 'quitó la fecha límite');
      if (changed.includes('tags')) await log('actualizó las etiquetas');
    }

    if (assigneeIds) {
      const names = 'SELECT u.id, u.name FROM task_assignees ta JOIN users u ON u.id = ta.user_id WHERE ta.task_id = $1';
      const { rows: before } = await db.query(names, [id]);
      await setAssignees(db, id, assigneeIds);
      const { rows: after } = await db.query(names, [id]);
      const added = after.filter((a) => !before.some((x) => x.id === a.id));
      const removed = before.filter((a) => !after.some((x) => x.id === a.id));
      if (added.length) await log(`asignó a ${added.map((a) => a.name).join(', ')}`);
      if (removed.length) await log(`quitó a ${removed.map((a) => a.name).join(', ')}`);
      if (added.length || removed.length) await touchTask(db, id);
    }
  });
  res.json(await getTask(id));
}));

r.post('/:id/move', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireTask(req.user, id, 'write');
  const columnId = v.id(req.body.column_id);
  const position = Math.floor(Number(req.body.position) || 0);
  await tx((db) => moveTask(db, id, columnId, position, req.user.id));
  res.json(await getTask(id));
}));

r.post('/:id/complete', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  const { task } = await requireTask(req.user, id, 'write');
  const { rows: [col] } = await query(
    'SELECT id FROM board_columns WHERE project_id = $1 AND is_done ORDER BY position, id LIMIT 1', [task.project_id]);
  if (!col) throw new HttpError(400, 'Este tablero no tiene ninguna columna marcada como "lista"');
  await tx((db) => moveTask(db, id, col.id, Number.MAX_SAFE_INTEGER, req.user.id));
  res.json(await getTask(id));
}));

r.post('/:id/reopen', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  const { task } = await requireTask(req.user, id, 'write');
  const { rows: [col] } = await query(
    'SELECT id FROM board_columns WHERE project_id = $1 AND NOT is_done ORDER BY position, id LIMIT 1', [task.project_id]);
  if (!col) throw new HttpError(400, 'No hay columnas abiertas en este tablero');
  await tx((db) => moveTask(db, id, col.id, Number.MAX_SAFE_INTEGER, req.user.id));
  res.json(await getTask(id));
}));

r.delete('/:id', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireTask(req.user, id, 'write');
  await query('DELETE FROM tasks WHERE id = $1', [id]);
  res.status(204).end();
}));

r.post('/:id/comments', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireTask(req.user, id, 'read');
  const { rows: [c] } = await query(
    `WITH c AS (INSERT INTO comments (task_id, user_id, body) VALUES ($1,$2,$3) RETURNING *)
     SELECT c.*, u.name AS user_name, u.color AS user_color FROM c LEFT JOIN users u ON u.id = c.user_id`,
    [id, req.user.id, v.text(req.body.body, 'comentario', 4000)],
  );
  res.status(201).json(c);
}));

r.post('/:id/checklist', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireTask(req.user, id, 'write');
  const { rows: [item] } = await query(
    `INSERT INTO checklist_items (task_id, text, position)
     VALUES ($1, $2, COALESCE((SELECT max(position) + 1 FROM checklist_items WHERE task_id = $1), 0)) RETURNING *`,
    [id, v.text(req.body.text, 'ítem', 300)]);
  await touchTask({ query }, id);
  res.status(201).json(item);
}));

export default r;
