import { Router } from 'express';
import { query } from '../db.js';
import { wrap, HttpError } from '../lib/http.js';
import * as v from '../lib/validate.js';

const r = Router();

async function ownComment(req) {
  const { rows: [c] } = await query('SELECT * FROM comments WHERE id = $1', [v.id(req.params.id)]);
  if (!c) throw new HttpError(404, 'Comentario no encontrado');
  if (c.user_id !== req.user.id && !req.user.is_admin) throw new HttpError(403, 'Solo podés modificar tus propios comentarios');
  return c;
}

r.patch('/:id', wrap(async (req, res) => {
  const c = await ownComment(req);
  const { rows: [updated] } = await query(
    `WITH c AS (UPDATE comments SET body = $2 WHERE id = $1 RETURNING *)
     SELECT c.*, u.name AS user_name, u.color AS user_color FROM c LEFT JOIN users u ON u.id = c.user_id`,
    [c.id, v.text(req.body.body, 'comentario', 4000)]);
  res.json(updated);
}));

r.delete('/:id', wrap(async (req, res) => {
  const c = await ownComment(req);
  await query('DELETE FROM comments WHERE id = $1', [c.id]);
  res.status(204).end();
}));

export default r;
