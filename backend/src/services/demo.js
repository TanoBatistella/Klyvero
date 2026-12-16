import crypto from 'node:crypto';
import { pool } from '../db.js';
import { config } from '../config.js';
import { readSchemaSql } from '../database/setup.js';

// Cada visita a la demo recibe una copia propia de los datos de ejemplo en un
// esquema de Postgres aparte (demo_<id>), así nadie ve lo que tocó otro.

const SPACE_ID = /^[a-f0-9]{12}$/;
export const schemaOf = (id) => `demo_${id}`;

let ready;
const ensureTable = () => {
  ready ??= pool.query(`
    CREATE TABLE IF NOT EXISTS public.demo_spaces (
      id         CHAR(12)    PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_seen  TIMESTAMPTZ NOT NULL DEFAULT now()
    )`).catch((err) => { ready = undefined; throw err; });
  return ready;
};

let seedSql;

export async function createDemoSpace() {
  await ensureTable();
  seedSql ??= await readSchemaSql();
  const id = crypto.randomBytes(6).toString('hex');
  const schema = schemaOf(id);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`CREATE SCHEMA ${schema}`);
    await client.query("SELECT set_config('search_path', $1, true)", [schema]);
    await client.query(seedSql);
    await client.query('INSERT INTO public.demo_spaces (id) VALUES ($1)', [id]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
  pruneDemoSpaces().catch((err) => console.error(`✖ No se pudieron limpiar demos viejas: ${err.message}`));
  return { id, schema };
}

/** Devuelve el esquema de un espacio vigente y marca la visita, o null si ya no existe. */
export async function touchDemoSpace(id) {
  if (!SPACE_ID.test(id)) return null;
  await ensureTable();
  const { rowCount } = await pool.query('UPDATE public.demo_spaces SET last_seen = now() WHERE id = $1', [id]);
  return rowCount ? schemaOf(id) : null;
}

export async function dropDemoSpace(id) {
  if (!SPACE_ID.test(id)) return;
  await pool.query(`DROP SCHEMA IF EXISTS ${schemaOf(id)} CASCADE`);
  await pool.query('DELETE FROM public.demo_spaces WHERE id = $1', [id]);
}

/** Borra los espacios inactivos y, si hay demasiados, los más viejos. */
export async function pruneDemoSpaces() {
  await ensureTable();
  const { rows } = await pool.query(
    `SELECT id FROM public.demo_spaces
      WHERE last_seen < now() - make_interval(hours => $1)
         OR id NOT IN (SELECT id FROM public.demo_spaces ORDER BY last_seen DESC LIMIT $2)`,
    [config.demoIdleHours, config.demoMaxSpaces],
  );
  for (const { id } of rows) await dropDemoSpace(id);
  return rows.length;
}
