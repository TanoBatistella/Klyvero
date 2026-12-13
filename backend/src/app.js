import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { pool } from './db.js';
import { requireAuth } from './middleware/auth.js';
import { demoGuard } from './middleware/demo.js';
import { errorHandler, notFound } from './middleware/errors.js';
import auth from './routes/auth.js';
import users from './routes/users.js';
import projects from './routes/projects.js';
import columns from './routes/columns.js';
import tasks from './routes/tasks.js';
import comments from './routes/comments.js';
import checklist from './routes/checklist.js';
import dashboard from './routes/dashboard.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '200kb' }));
  app.use('/api', demoGuard);

  app.get('/api/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ ok: true, demo: config.demoMode });
  });

  app.use('/api/auth', auth);

  app.use('/api', requireAuth);
  app.use('/api/users', users);
  app.use('/api/projects', projects);
  app.use('/api/columns', columns);
  app.use('/api/tasks', tasks);
  app.use('/api/comments', comments);
  app.use('/api/checklist', checklist);
  app.use('/api', dashboard);

  if (config.staticDir) {
    app.use(express.static(config.staticDir, { maxAge: '1h', index: false }));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(config.staticDir, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
