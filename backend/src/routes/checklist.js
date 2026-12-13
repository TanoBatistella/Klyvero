import { Router } from 'express';
import { query, tx } from '../db.js';
import { wrap, HttpError } from '../lib/http.js';
import * as v from '../lib/validate.js';
import { requireTask } from '../services/access.js';
import { logActivity, touchTask } from '../services/tasks.js';

const r = Router();

async function loadItem(req) {
  const { rows: [item] } = await query('SELECT * FROM checklist_items WHERE id = $1', [v.id(req.params.id)]);
  if (!item) throw new HttpError(404, 'Ítem no encontrado');
  await requireTask(req.user, item.task_id, 'write');
  return item;
}

r.patch('/:id', wrap(async (req, res) => {
  const item = await loadItem(req);
  const text = req.body.text !== undefined ? v.text(req.body.text, 'ítem', 300) : null;
  const done = typeof req.body.done === 'boolean' ? req.body.done : null;
  const updated = await tx(async (db) => {
    const { rows: [row] } = await db.query(
      'UPDATE checklist_items SET text = COALESCE($2, text), done = COALESCE($3, done) WHERE id = $1 RETURNING *',
      [item.id, text, done]);
    if (done === true && !item.done) await logActivity(db, item.task_id, req.user.id, `completó "${item.text}"`);
    await touchTask(db, item.task_id);
    return row;
  });
  res.json(updated);
}));

r.delete('/:id', wrap(async (req, res) => {
  const item = await loadItem(req);
  await query('DELETE FROM checklist_items WHERE id = $1', [item.id]);
  res.status(204).end();
}));

export default r;
