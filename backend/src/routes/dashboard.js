import { Router } from 'express';
import { query } from '../db.js';
import { wrap } from '../lib/http.js';
import { visibleTo } from '../services/access.js';

const r = Router();

r.get('/dashboard', wrap(async (req, res) => {
  const { rows: [stats] } = await query(`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE bc.is_done)::int AS done,
           count(*) FILTER (WHERE NOT bc.is_done AND t.due_date < current_date)::int AS overdue,
           count(*) FILTER (WHERE NOT bc.is_done AND t.due_date BETWEEN current_date AND current_date + 7)::int AS due_week,
           count(*) FILTER (WHERE NOT bc.is_done AND t.priority = 'high')::int AS high_open,
           count(*) FILTER (WHERE NOT bc.is_done AND t.priority = 'medium')::int AS medium_open,
           count(*) FILTER (WHERE NOT bc.is_done AND t.priority = 'low')::int AS low_open,
           count(*) FILTER (WHERE bc.is_done AND t.updated_at > now() - interval '7 days')::int AS done_week
      FROM tasks t JOIN board_columns bc ON bc.id = t.column_id JOIN projects p ON p.id = t.project_id
     WHERE ${visibleTo(1)}`, [req.user.id]);
  res.json({ stats });
}));

r.get('/activity', wrap(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const { rows } = await query(
    `SELECT c.id, c.body, c.created_at, c.task_id, t.title AS task_title, t.project_id,
            u.id AS user_id, u.name AS user_name, u.color AS user_color
       FROM comments c JOIN tasks t ON t.id = c.task_id JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = c.user_id
      WHERE ${visibleTo(1)}
      ORDER BY c.created_at DESC, c.id DESC LIMIT $2`, [req.user.id, limit]);
  res.json(rows);
}));

export default r;
