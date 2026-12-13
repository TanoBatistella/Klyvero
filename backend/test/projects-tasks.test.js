import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, client } from './helpers.js';

let srv;
let api;
let tiziano; let valen; let sofia;

before(async () => {
  srv = await startServer();
  api = client(srv.url);
  tiziano = api.as(await api.login('tiziano'));
  valen = api.as(await api.login('valentina'));
  sofia = api.as(await api.login('sofia'));
});
after(() => srv.close());

describe('proyectos y permisos', () => {
  test('los privados solo los ven sus miembros (y el admin)', async () => {
    const names = (r) => r.body.map((p) => p.name);
    assert.ok(!names(await valen.get('/projects')).includes('App Móvil v2'));
    assert.ok(names(await tiziano.get('/projects')).includes('App Móvil v2'));
    assert.equal((await valen.get('/projects/3/board')).status, 404, 'no se revela que existe');
  });

  test('nivel de acceso en el tablero', async () => {
    assert.equal((await valen.get('/projects/1/board')).body.access, 'write');
    assert.equal((await sofia.get('/projects/2/board')).body.access, 'read');
    assert.equal((await tiziano.get('/projects/2/board')).body.access, 'owner');
  });

  test('crear proyecto: columnas por defecto y el creador queda como dueño y miembro', async () => {
    const r = await valen.post('/projects', { name: 'Evento anual', member_ids: [3] });
    assert.equal(r.status, 201);
    assert.equal(r.body.owner_id, (await valen.get('/auth/me')).body.id);
    assert.equal(r.body.members.length, 2);
    const board = await valen.get(`/projects/${r.body.id}/board`);
    assert.deepEqual(board.body.columns.map((c) => c.name), ['Por hacer', 'En marcha', 'En revisión', 'Listo']);
    assert.ok(board.body.columns.at(-1).is_done);
  });

  test('solo el dueño o el admin editan/eliminan el proyecto', async () => {
    assert.equal((await valen.patch('/projects/1', { name: 'X' })).status, 403);
    const r = await tiziano.patch('/projects/1', { description: 'Actualizado' });
    assert.equal(r.status, 200);
    assert.equal(r.body.description, 'Actualizado');
    assert.equal((await valen.del('/projects/1')).status, 403);
    assert.equal((await valen.post('/projects', { name: '' })).status, 400);
  });

  test('columnas: crear, renombrar, reordenar y no dejar el tablero vacío', async () => {
    const p = (await valen.post('/projects', { name: 'Columnas' })).body;
    const col = await valen.post(`/projects/${p.id}/columns`, { name: 'Bloqueado' });
    assert.equal(col.status, 201);
    assert.equal((await valen.patch(`/columns/${col.body.id}`, { name: 'Trabado' })).body.name, 'Trabado');

    let cols = (await valen.get(`/projects/${p.id}/board`)).body.columns;
    const order = cols.map((c) => c.id).reverse();
    assert.equal((await valen.post(`/projects/${p.id}/columns/order`, { order })).status, 204);
    cols = (await valen.get(`/projects/${p.id}/board`)).body.columns;
    assert.deepEqual(cols.map((c) => c.id), order);

    for (const c of cols.slice(1)) assert.equal((await valen.del(`/columns/${c.id}`)).status, 204);
    assert.equal((await valen.del(`/columns/${cols[0].id}`)).status, 400);
    assert.equal((await sofia.post('/projects/2/columns', { name: 'X' })).status, 403);
  });
});

describe('tareas', () => {
  let taskId;

  test('crear con todos los campos', async () => {
    const r = await valen.post('/tasks', {
      project_id: 1, column_id: 1, title: '  Nueva campaña  ', priority: 'high',
      due_date: '2030-05-10', tags: ['Ads', 'Ads', ' Social '], assignee_ids: [5, 6, 999],
    });
    assert.equal(r.status, 201);
    taskId = r.body.id;
    assert.equal(r.body.title, 'Nueva campaña');
    assert.deepEqual(r.body.tags, ['Ads', 'Social']);
    assert.deepEqual(r.body.assignees.map((a) => a.id).sort(), [5, 6], 'ignora usuarios inexistentes');
    assert.equal(r.body.due_date, '2030-05-10');
  });

  test('validaciones', async () => {
    const base = { project_id: 1, column_id: 1, title: 'X' };
    assert.equal((await valen.post('/tasks', { ...base, title: '' })).status, 400);
    assert.equal((await valen.post('/tasks', { ...base, priority: 'urgente' })).status, 400);
    assert.equal((await valen.post('/tasks', { ...base, due_date: '10/05/2030' })).status, 400);
    assert.equal((await valen.post('/tasks', { ...base, column_id: 5 })).status, 400, 'columna de otro proyecto');
    assert.equal((await valen.post('/tasks', { ...base, title: 'x'.repeat(201) })).status, 400);
    assert.equal((await sofia.post('/tasks', { project_id: 2, column_id: 5, title: 'X' })).status, 403);
  });

  test('editar registra el historial solo si algo cambió', async () => {
    await valen.patch(`/tasks/${taskId}`, { priority: 'low', due_date: null, assignee_ids: [5], title: 'Nueva campaña' });
    const t = (await valen.get(`/tasks/${taskId}`)).body;
    const msgs = t.activity.map((a) => a.message);
    assert.ok(msgs.includes('cambió la prioridad a Baja'));
    assert.ok(msgs.includes('quitó la fecha límite'));
    assert.ok(msgs.some((m) => m.startsWith('quitó a ')));
    assert.ok(!msgs.some((m) => m.startsWith('renombró')), 'el título no cambió');
    assert.equal(t.due_date, null);
    assert.equal(t.access, 'write');
  });

  test('mover entre columnas y dentro de la misma columna', async () => {
    const r = await valen.post(`/tasks/${taskId}/move`, { column_id: 2, position: 0 });
    assert.equal(r.body.column_id, 2);
    assert.equal(r.body.position, 0);
    const board = (await valen.get('/projects/1/board')).body;
    for (const colId of [1, 2]) {
      const positions = board.tasks.filter((t) => t.column_id === colId).map((t) => t.position).sort((a, b) => a - b);
      assert.deepEqual(positions, positions.map((_, i) => i), `posiciones consecutivas en columna ${colId}`);
    }
    const again = await valen.post(`/tasks/${taskId}/move`, { column_id: 2, position: 99 });
    assert.equal(again.body.position, board.tasks.filter((t) => t.column_id === 2).length - 1);
    assert.equal((await valen.post(`/tasks/${taskId}/move`, { column_id: 5, position: 0 })).status, 400);
  });

  test('completar y reabrir', async () => {
    const done = await valen.post(`/tasks/${taskId}/complete`);
    assert.equal(done.status, 200);
    assert.equal(done.body.is_done, true);
    assert.equal(done.body.column_name, 'Listo');
    const open = await valen.post(`/tasks/${taskId}/reopen`);
    assert.equal(open.body.is_done, false);
    assert.equal(open.body.column_name, 'Por hacer');
  });

  test('checklist: crear, tildar (queda en historial), editar y borrar', async () => {
    const a = await valen.post(`/tasks/${taskId}/checklist`, { text: 'Primer paso' });
    await valen.post(`/tasks/${taskId}/checklist`, { text: 'Segundo paso' });
    assert.equal(a.status, 201);
    assert.equal((await valen.patch(`/checklist/${a.body.id}`, { done: true })).body.done, true);
    assert.equal((await valen.patch(`/checklist/${a.body.id}`, { text: 'Paso 1' })).body.text, 'Paso 1');
    const t = (await valen.get(`/tasks/${taskId}`)).body;
    assert.equal(t.checklist_total, 2);
    assert.equal(t.checklist_done, 1);
    assert.ok(t.activity.some((x) => x.message === 'completó "Primer paso"'));
    assert.equal((await sofia.patch('/checklist/10', { done: false })).status, 403);
  });

  test('comentarios: cualquiera que vea puede comentar; solo el autor edita', async () => {
    const c = await sofia.post('/tasks/11/comments', { body: 'Desde afuera del proyecto' });
    assert.equal(c.status, 201, 'proyecto público: comentar está permitido');
    assert.equal((await valen.patch(`/comments/${c.body.id}`, { body: 'hack' })).status, 403);
    assert.equal((await sofia.patch(`/comments/${c.body.id}`, { body: 'Editado' })).body.body, 'Editado');
    assert.equal((await tiziano.del(`/comments/${c.body.id}`)).status, 204, 'el admin modera');
    assert.equal((await sofia.post('/tasks/11/comments', { body: '   ' })).status, 400);
    assert.equal((await valen.post('/tasks/14/comments', { body: 'x' })).status, 404, 'tarea de proyecto privado');
  });

  test('búsqueda respeta la visibilidad y los filtros', async () => {
    const all = (await valen.get('/tasks?q=a')).body;
    assert.ok(all.every((t) => t.project_id !== 3));
    const mine = (await valen.get('/tasks?assignee=5&open=1')).body;
    assert.ok(mine.length > 0 && mine.every((t) => !t.is_done && t.assignees.some((a) => a.id === 5)));
    assert.equal((await valen.get('/tasks?from=hoy')).status, 400);
  });

  test('eliminar tarea', async () => {
    assert.equal((await valen.del(`/tasks/${taskId}`)).status, 204);
    assert.equal((await valen.get(`/tasks/${taskId}`)).status, 404);
  });
});

describe('dashboard y errores', () => {
  test('métricas y actividad', async () => {
    const d = await valen.get('/dashboard');
    assert.equal(typeof d.body.stats.total, 'number');
    const a = await valen.get('/activity?limit=3');
    assert.ok(a.body.length <= 3);
  });

  test('JSON inválido y rutas inexistentes', async () => {
    const res = await fetch(`${srv.url}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{mal' });
    assert.equal(res.status, 400);
    assert.equal((await valen.get('/no-existe')).status, 404);
    assert.equal((await valen.get('/tasks/abc')).status, 400);
  });
});
