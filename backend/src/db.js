import { AsyncLocalStorage } from 'node:async_hooks';
import pg from 'pg';
import { config, sslOption } from './config.js';

pg.types.setTypeParser(1082, (value) => value);

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: sslOption(config.databaseUrl),
});

// En la demo pública cada visitante trabaja en su propio esquema de Postgres.
// El esquema activo viaja con la request y se aplica a cada consulta.
const scope = new AsyncLocalStorage();

export const runInSchema = (schema, fn) => scope.run(schema, fn);

async function withClient(fn) {
  const schema = scope.getStore();
  const client = await pool.connect();
  let broken;
  try {
    if (schema) await client.query("SELECT set_config('search_path', $1, false)", [schema]);
    return await fn(client);
  } finally {
    if (schema) await client.query('RESET search_path').catch((err) => { broken = err; });
    client.release(broken);
  }
}

export const query = (text, params) => (scope.getStore()
  ? withClient((client) => client.query(text, params))
  : pool.query(text, params));

export const tx = (fn) => withClient(async (client) => {
  await client.query('BEGIN');
  try {
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
});
