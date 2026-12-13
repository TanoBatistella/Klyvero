import 'dotenv/config';

const base = new URL(process.env.DATABASE_URL || 'postgres://klyvero:klyvero@localhost:5433/klyvero');
base.pathname = `${base.pathname}_test`;
process.env.DATABASE_URL = base.toString();

const { resetDatabase } = await import('../src/database/setup.js');
const { createApp } = await import('../src/app.js');
const { pool } = await import('../src/db.js');

export const PASSWORD = 'klyvero123';

export async function startServer() {
  await resetDatabase(process.env.DATABASE_URL, { quiet: true });
  const server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const url = `http://127.0.0.1:${server.address().port}/api`;
  return {
    url,
    close: async () => {
      await new Promise((r) => server.close(r));
      await pool.end();
    },
  };
}

export function client(url) {
  const call = async (method, path, body, token) => {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(url + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  call.login = async (username, password = PASSWORD) => {
    const res = await call('POST', '/auth/login', { username, password });
    if (res.status !== 200) throw new Error(`login ${username}: ${res.status} ${JSON.stringify(res.body)}`);
    return res.body.token;
  };
  call.as = (token) => ({
    get: (p) => call('GET', p, undefined, token),
    post: (p, b = {}) => call('POST', p, b, token),
    patch: (p, b) => call('PATCH', p, b, token),
    del: (p) => call('DELETE', p, undefined, token),
  });
  return call;
}
