import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { applySchema } from './database/setup.js';

async function waitForDb(retries = 15) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      if (attempt === retries) {
        throw new Error(`No se pudo conectar a PostgreSQL: ${err.message}. ¿Está corriendo "docker compose up -d"?`);
      }
      console.log(`Esperando a PostgreSQL… (${attempt}/${retries})`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function ensureSchema() {
  const { rows } = await pool.query("SELECT to_regclass('public.users') AS table");
  if (rows[0].table) return;
  if (!config.autoInitDb) {
    throw new Error('La base no tiene tablas. Ejecutá "npm run db:reset" desde la raíz del proyecto.');
  }
  console.log('Base vacía: creando tablas y datos de ejemplo…');
  await applySchema(config.databaseUrl);
}

function scheduleDemoReset() {
  if (!config.demoMode) return;
  const every = config.demoResetHours * 60 * 60 * 1000;
  setInterval(() => {
    applySchema(config.databaseUrl)
      .then(() => console.log('Demo: datos de ejemplo restaurados'))
      .catch((err) => console.error(`✖ No se pudo restaurar la demo: ${err.message}`));
  }, every).unref();
  console.log(`Demo: los datos se restauran cada ${config.demoResetHours} h`);
}

function listen(app) {
  const server = app.listen(config.port, () => {
    console.log(`Klyvero API en http://localhost:${config.port}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`✖ El puerto ${config.port} ya está en uso: probablemente Klyvero ya está corriendo en otra terminal.`);
      console.error('  Cerrala o cambiá PORT en backend/.env.');
    } else {
      console.error(`✖ ${err.message}`);
    }
    process.exit(1);
  });
}

try {
  await waitForDb();
  await ensureSchema();
  listen(createApp());
  scheduleDemoReset();
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exit(1);
}
