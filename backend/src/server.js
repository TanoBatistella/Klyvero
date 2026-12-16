import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { applySchema } from './database/setup.js';
import { pruneDemoSpaces } from './services/demo.js';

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

function scheduleDemoCleanup() {
  if (!config.demoMode) return;
  const prune = () => pruneDemoSpaces()
    .then((n) => n && console.log(`Demo: ${n} copia(s) inactiva(s) eliminada(s)`))
    .catch((err) => console.error(`✖ No se pudieron limpiar demos viejas: ${err.message}`));
  prune();
  setInterval(prune, 15 * 60 * 1000).unref();
  console.log(`Demo: cada visita tiene su copia de los datos; se borra tras ${config.demoIdleHours} h sin uso`);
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
  // En la demo los datos base se restauran al arrancar: los visitantes solo tocan su propia copia.
  if (config.demoMode) await applySchema(config.databaseUrl);
  listen(createApp());
  scheduleDemoCleanup();
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exit(1);
}
