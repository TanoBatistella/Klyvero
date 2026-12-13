import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, client } from './helpers.js';

let srv;
let api;

before(async () => {
  srv = await startServer();
  api = client(srv.url);
});
after(() => srv.close());

describe('autenticación', () => {
  test('sin token devuelve 401', async () => {
    const r = await api('GET', '/projects');
    assert.equal(r.status, 401);
  });

  test('token mal formado devuelve 401', async () => {
    const r = await api('GET', '/projects', undefined, 'abc');
    assert.equal(r.status, 401);
  });

  test('contraseña incorrecta devuelve 401 sin revelar el motivo', async () => {
    const r = await api('POST', '/auth/login', { username: 'valentina', password: 'mal' });
    assert.equal(r.status, 401);
    assert.equal(r.body.error, 'Usuario o contraseña incorrectos');
  });

  test('login con usuario o email (sin importar mayúsculas)', async () => {
    const a = await api('POST', '/auth/login', { username: 'VALENTINA', password: 'klyvero123' });
    assert.equal(a.status, 200);
    assert.match(a.body.token, /^[a-f0-9]{64}$/);
    assert.equal(a.body.user.username, 'valentina');
    assert.equal(a.body.user.password_hash, undefined, 'nunca se expone el hash');
    const b = await api('POST', '/auth/login', { username: 'valentina@klyvero.dev', password: 'klyvero123' });
    assert.equal(b.status, 200);
  });

  test('/auth/me devuelve el usuario y logout invalida el token', async () => {
    const token = await api.login('lucas');
    const me = await api.as(token).get('/auth/me');
    assert.equal(me.body.name, 'Lucas Pereyra');
    assert.equal((await api.as(token).post('/auth/logout')).status, 204);
    assert.equal((await api.as(token).get('/auth/me')).status, 401);
  });

  test('bloquea tras varios intentos fallidos', async () => {
    for (let i = 0; i < 8; i++) await api('POST', '/auth/login', { username: 'martin', password: 'x' });
    const r = await api('POST', '/auth/login', { username: 'martin', password: 'klyvero123' });
    assert.equal(r.status, 429);
  });

  test('cambio de contraseña: valida la actual y cierra otras sesiones', async () => {
    const t1 = await api.login('camila');
    const t2 = await api.login('camila');
    const bad = await api.as(t1).post('/auth/password', { current: 'nope', next: 'nueva123' });
    assert.equal(bad.status, 400);
    const short = await api.as(t1).post('/auth/password', { current: 'klyvero123', next: '123' });
    assert.equal(short.status, 400);
    const ok = await api.as(t1).post('/auth/password', { current: 'klyvero123', next: 'nueva123' });
    assert.equal(ok.status, 204);
    assert.equal((await api.as(t1).get('/auth/me')).status, 200, 'la sesión actual sigue');
    assert.equal((await api.as(t2).get('/auth/me')).status, 401, 'las otras se cierran');
    assert.ok(await api.login('camila', 'nueva123'));
  });
});

describe('usuarios', () => {
  test('listado con contadores de tareas y sin hash', async () => {
    const token = await api.login('valentina');
    const r = await api.as(token).get('/users');
    assert.equal(r.status, 200);
    assert.ok(r.body.length >= 6);
    const valen = r.body.find((u) => u.username === 'valentina');
    assert.equal(typeof valen.open_tasks, 'number');
    assert.ok(r.body.every((u) => u.password_hash === undefined));
  });

  test('solo el admin crea y elimina usuarios', async () => {
    const valen = api.as(await api.login('valentina'));
    const admin = api.as(await api.login('tiziano'));
    const nuevo = { name: 'Juan Pérez', username: 'jperez', email: 'juan@klyvero.dev', password: 'secreto1' };

    assert.equal((await valen.post('/users', nuevo)).status, 403);
    const created = await admin.post('/users', nuevo);
    assert.equal(created.status, 201);
    assert.ok(await api.login('jperez', 'secreto1'), 'el nuevo usuario puede ingresar');

    assert.equal((await admin.post('/users', nuevo)).status, 409, 'usuario duplicado');
    assert.equal((await admin.post('/users', { ...nuevo, username: 'Mal Nombre', email: 'x@y.z' })).status, 400);
    assert.equal((await valen.del(`/users/${created.body.id}`)).status, 403);
    assert.equal((await admin.del(`/users/${created.body.id}`)).status, 204);
  });

  test('cada uno edita su perfil pero no el de otros', async () => {
    const tokenValen = await api.login('valentina');
    const valen = api.as(tokenValen);
    const me = (await valen.get('/auth/me')).body;
    const ok = await valen.patch(`/users/${me.id}`, { role: 'Líder de contenidos Sr.' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.role, 'Líder de contenidos Sr.');
    assert.equal((await valen.patch('/users/1', { role: 'x' })).status, 403);
    assert.equal((await valen.patch(`/users/${me.id}`, { is_admin: true })).status, 403, 'no puede auto-promoverse');
    assert.equal((await valen.patch(`/users/${me.id}`, { color: 'rojo' })).status, 400);
  });

  test('el admin no puede eliminarse ni quitarse el rol', async () => {
    const admin = api.as(await api.login('tiziano'));
    assert.equal((await admin.del('/users/1')).status, 400);
    assert.equal((await admin.patch('/users/1', { is_admin: false })).status, 400);
  });

  test('el reseteo de contraseña por el admin cierra las sesiones del usuario', async () => {
    const tokenLucas = await api.login('lucas');
    const admin = api.as(await api.login('tiziano'));
    const lucas = (await api.as(tokenLucas).get('/auth/me')).body;
    assert.equal((await admin.patch(`/users/${lucas.id}`, { password: 'reset123' })).status, 200);
    assert.equal((await api.as(tokenLucas).get('/auth/me')).status, 401);
    assert.ok(await api.login('lucas', 'reset123'));
  });
});
