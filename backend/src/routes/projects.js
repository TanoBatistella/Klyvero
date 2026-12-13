import { Router } from 'express';
import { query, tx } from '../db.js';
import { wrap } from '../lib/http.js';
import * as v from '../lib/validate.js';
import { visibleTo, requireProject } from '../services/access.js';
import { TASK_SELECT, TASK_GROUP } from '../services/tasks.js';

const r = Router();

const DEFAULT_COLUMNS = ['Por hacer', 'En marcha', 'En revisión', 'Listo'];

const PROJECT_SELECT = `
  SELECT p.*,
    (SELECT count(*)::int FROM tasks t WHERE t.project_id = p.id) AS task_count,
    (SELECT count(*)::int FROM tasks t JOIN board_columns bc ON bc.id = t.column_id
      WHERE t.project_id = p.id AND bc.is_done) AS done_count,
    COALESCE((SELECT json_agg(json_build_object('id', u.id, 'name', u.name, 'username', u.username,
                                                'color', u.color, 'role', u.role) ORDER BY u.name)
       FROM project_members pm JOIN users u ON u.id = pm.user_id WHERE pm.project_id = p.id), '[]') AS members
  FROM projects p`;

const getProject = async (id) => (await query(`${PROJECT_SELECT} WHERE p.id = $1`, [id])).rows[0];

async function setMembers(db, projectId, memberIds, ownerId) {
  const list = [...new Set([...v.ids(memberIds, 'Miembros'), ownerId].filter(Boolean))];
  await db.query('DELETE FROM project_members WHERE project_id = $1', [projectId]);
  await db.query(
    `INSERT INTO project_members (project_id, user_id)
     SELECT $1, u.id FROM users u WHERE u.id = ANY($2::int[]) ON CONFLICT DO NOTHING`,
    [projectId, list],
  );
}

r.get('/', wrap(async (req, res) => {
  const { rows } = await query(`${PROJECT_SELECT} WHERE ${visibleTo(1)} ORDER BY p.created_at, p.id`, [req.user.id]);
  res.json(rows);
}));

r.post('/', wrap(async (req, res) => {
  const b = req.body;
  const name = v.text(b.name, 'nombre', 140);
  const id = await tx(async (db) => {
    const { rows: [p] } = await db.query(
      'INSERT INTO projects (name, description, color, is_public, owner_id) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [name, String(b.description ?? ''), b.color ? v.color(b.color) : '#4a6b8a', b.is_public ?? true, req.user.id],
    );
    for (const [i, col] of DEFAULT_COLUMNS.entries()) {
      await db.query('INSERT INTO board_columns (project_id, name, position, is_done) VALUES ($1,$2,$3,$4)',
        [p.id, col, i, i === DEFAULT_COLUMNS.length - 1]);
    }
    await setMembers(db, p.id, b.member_ids ?? [], req.user.id);
    return p.id;
  });
  res.status(201).json(await getProject(id));
}));

r.patch('/:id', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireProject(req.user, id, 'owner');
  const b = req.body;
  await tx(async (db) => {
    const { rows: [p] } = await db.query(
      `UPDATE projects SET name = COALESCE($2, name), description = COALESCE($3, description),
         color = COALESCE($4, color), is_public = COALESCE($5, is_public) WHERE id = $1 RETURNING owner_id`,
      [id, b.name !== undefined ? v.text(b.name, 'nombre', 140) : null, b.description ?? null,
        b.color ? v.color(b.color) : null, typeof b.is_public === 'boolean' ? b.is_public : null],
    );
    if (b.member_ids !== undefined) await setMembers(db, id, b.member_ids, p.owner_id);
  });
  res.json(await getProject(id));
}));

r.delete('/:id', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireProject(req.user, id, 'owner');
  await query('DELETE FROM projects WHERE id = $1', [id]);
  res.status(204).end();
}));

r.get('/:id/board', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  const access = await requireProject(req.user, id, 'read');
  const [project, cols, tasks] = await Promise.all([
    getProject(id),
    query('SELECT * FROM board_columns WHERE project_id = $1 ORDER BY position, id', [id]),
    query(`${TASK_SELECT} WHERE t.project_id = $1 ${TASK_GROUP} ORDER BY t.position, t.id`, [id]),
  ]);
  res.json({ project, columns: cols.rows, tasks: tasks.rows, access });
}));

r.post('/:id/columns', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireProject(req.user, id, 'write');
  const { rows: [col] } = await query(
    `INSERT INTO board_columns (project_id, name, position, is_done)
     VALUES ($1, $2, COALESCE((SELECT max(position) + 1 FROM board_columns WHERE project_id = $1), 0), $3)
     RETURNING *`,
    [id, v.text(req.body.name, 'nombre', 80), !!req.body.is_done],
  );
  res.status(201).json(col);
}));

r.post('/:id/columns/order', wrap(async (req, res) => {
  const id = v.id(req.params.id);
  await requireProject(req.user, id, 'write');
  await query(
    `UPDATE board_columns c SET position = o.pos - 1 FROM unnest($1::int[]) WITH ORDINALITY o(id, pos)
      WHERE c.id = o.id AND c.project_id = $2`, [v.ids(req.body.order, 'Orden'), id]);
  res.status(204).end();
}));

export default r;
