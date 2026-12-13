import { Router } from 'express';
import { query } from '../db.js';
import { wrap, HttpError } from '../lib/http.js';
import * as v from '../lib/validate.js';
import { requireColumn } from '../services/access.js';

const r = Router();

r.patch('/:id', wrap(async (req, res) => {
  const col = await requireColumn(req.user, v.id(req.params.id));
  const { rows: [updated] } = await query(
    'UPDATE board_columns SET name = COALESCE($2, name), is_done = COALESCE($3, is_done) WHERE id = $1 RETURNING *',
    [col.id, req.body.name !== undefined ? v.text(req.body.name, 'nombre', 80) : null,
      typeof req.body.is_done === 'boolean' ? req.body.is_done : null]);
  res.json(updated);
}));

r.delete('/:id', wrap(async (req, res) => {
  const col = await requireColumn(req.user, v.id(req.params.id));
  const { rows: [{ n }] } = await query('SELECT count(*)::int AS n FROM board_columns WHERE project_id = $1', [col.project_id]);
  if (n <= 1) throw new HttpError(400, 'El tablero necesita al menos una columna');
  await query('DELETE FROM board_columns WHERE id = $1', [col.id]);
  res.status(204).end();
}));

export default r;
