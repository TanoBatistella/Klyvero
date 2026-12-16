import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const staticDir = await mkdtemp(path.join(tmpdir(), 'klyvero-web-'));
await writeFile(path.join(staticDir, 'index.html'), '<!doctype html><title>Klyvero</title>');
process.env.DEMO_MODE = 'true';
process.env.STATIC_DIR = staticDir;

const { startServer, client } = await import('./helpers.js');

let srv;
let api;
let admin;

before(async () => {
  srv = await startServer();
  api = client(srv.url);
  admin = api.as(await api.login('tiziano'));
});
after(async () => {
  await srv.close();
  await rm(staticDir, { recursive: true, force: true });
});

describe('modo demo', () => {
  test('health informa que es una demo', async () => {
    const r = await api('GET', '/health');
    assert.deepEqual(r.body, { ok: true, demo: true });
  });

  test('no permite cambiar la propia contraseña', async () => {
    const r = await admin.post('/auth/password', { current: 'klyvero123', password: 'otraclave' });
    assert.equal(r.status, 403);
  });

  test('no permite cambiar contraseñas ajenas ni eliminar usuarios', async () => {
    assert.equal((await admin.patch('/users/2', { password: 'otraclave' })).status, 403);
    assert.equal((await admin.del('/users/2')).status, 403);
  });

  test('el resto de la edición funciona', async () => {
    const r = await admin.patch('/users/2', { role: 'Diseño' });
    assert.equal(r.status, 200);
  });

  test('cada ingreso trabaja en su propia copia de los datos', async () => {
    const other = api.as(await api.login('tiziano'));
    const created = await admin.post('/projects', { name: 'Solo mío' });
    assert.equal(created.status, 201);
    const mine = (await admin.get('/projects')).body.map((p) => p.name);
    const theirs = (await other.get('/projects')).body.map((p) => p.name);
    assert.ok(mine.includes('Solo mío'));
    assert.ok(!theirs.includes('Solo mío'));
    const camila = (await other.get('/users')).body.find((u) => u.id === 2);
    assert.notEqual(camila.role, 'Diseño');
  });

  test('los tokens sin copia propia no sirven y al salir se borra la copia', async () => {
    const token = await api.login('camila');
    const [space, raw] = token.split('.');
    assert.equal((await api.as(raw).get('/auth/me')).status, 401);
    assert.equal((await api.as(token).post('/auth/logout')).status, 204);
    assert.equal((await api.as(token).get('/auth/me')).status, 401);
    assert.match(space, /^[a-f0-9]{12}$/);
  });
});

describe('frontend publicado', () => {
  const origin = () => srv.url.replace(/\/api$/, '');

  test('sirve la web y resuelve rutas del cliente', async () => {
    for (const route of ['/', '/projects/1', '/calendar']) {
      const res = await fetch(origin() + route);
      assert.equal(res.status, 200);
      assert.match(await res.text(), /Klyvero/);
    }
  });

  test('las rutas de API inexistentes siguen dando 404 JSON', async () => {
    const r = await admin.get('/no-existe');
    assert.equal(r.status, 404);
    assert.equal(r.body.error, 'Ruta no encontrada');
  });
});
