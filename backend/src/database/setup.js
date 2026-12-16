import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { sslOption } from '../config.js';

const SQL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../db');
const SQL_FILES = ['01_schema.sql', '02_seed.sql'];

export async function readSchemaSql() {
  const parts = await Promise.all(SQL_FILES.map((file) => readFile(path.join(SQL_DIR, file), 'utf8')));
  return parts.join('\n');
}

async function withClient(connectionString, fn) {
  const client = new pg.Client({ connectionString, ssl: sslOption(connectionString) });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

export async function ensureDatabase(url) {
  const target = new URL(url);
  const name = decodeURIComponent(target.pathname.slice(1));
  const admin = new URL(url);
  admin.pathname = '/postgres';
  return withClient(admin.toString(), async (client) => {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (rowCount) return false;
    await client.query(`CREATE DATABASE "${name.replace(/"/g, '')}"`);
    return true;
  });
}

export async function applySchema(url, { log = () => {} } = {}) {
  await withClient(url, async (client) => {
    for (const file of SQL_FILES) {
      await client.query(await readFile(path.join(SQL_DIR, file), 'utf8'));
      log(`✔ ${file}`);
    }
  });
}

export async function resetDatabase(url, { quiet = false } = {}) {
  const log = quiet ? () => {} : console.log;
  if (await ensureDatabase(url)) log(`✔ base "${new URL(url).pathname.slice(1)}" creada`);
  await applySchema(url, { log });
}
