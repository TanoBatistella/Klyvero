import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { canManageProject } from '../../lib/permissions.js';
import { useConfirm } from '../../context/confirmContext.js';
import { PRIORITY } from '../../lib/constants.js';
import { dueState, parseDate } from '../../lib/dates.js';
import TaskModal from '../tasks/TaskModal.jsx';
import ProjectModal from '../projects/ProjectModal.jsx';
import BoardHeader from './BoardHeader.jsx';
import { EMPTY_FILTERS } from './boardOptions.js';
import BoardColumn from './BoardColumn.jsx';
import { useBoardDnd } from './useBoardDnd.js';

const SORTERS = {
  position: (a, b) => a.position - b.position || a.id - b.id,
  due: (a, b) => (parseDate(a.due_date) ?? Infinity) - (parseDate(b.due_date) ?? Infinity) || a.id - b.id,
  priority: (a, b) => PRIORITY[b.priority].rank - PRIORITY[a.priority].rank || a.id - b.id,
};

export default function BoardPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { notify, refresh, currentUser } = useApp();
  const confirm = useConfirm();
  const [board, setBoard] = useState(null);
  const [sort, setSort] = useState('position');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [creatingIn, setCreatingIn] = useState(null);
  const [newColumn, setNewColumn] = useState(null);
  const [editProject, setEditProject] = useState(false);

  const openTaskId = Number(params.get('task')) || null;

  const load = useCallback(async () => {
    try {
      setBoard(await api.get(`/projects/${id}/board`));
    } catch (e) {
      notify(e.message, 'error');
      navigate('/projects');
    }
  }, [id, notify, navigate]);

  useEffect(() => { setBoard(null); setFilters(EMPTY_FILTERS); load(); }, [load]);

  const act = useCallback(async (promise, okMsg) => {
    try {
      const res = await promise;
      if (okMsg) notify(okMsg);
      return res ?? true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    } finally {
      await load();
      refresh();
    }
  }, [load, refresh, notify]);

  const filtersOn = !!(filters.text || filters.priority || filters.person || filters.overdue);

  const byColumn = useMemo(() => {
    const map = new Map(board?.columns.map((c) => [c.id, []]) ?? []);
    if (!board) return map;
    const needle = filters.text.trim().toLowerCase();
    for (const t of board.tasks) {
      if (filters.priority && t.priority !== filters.priority) continue;
      if (filters.person && !t.assignees.some((a) => a.id === filters.person)) continue;
      if (filters.overdue && dueState(t.due_date, t.is_done) !== 'overdue') continue;
      if (needle && !`${t.title} ${t.description} ${t.tags.join(' ')}`.toLowerCase().includes(needle)) continue;
      map.get(t.column_id)?.push(t);
    }
    for (const list of map.values()) list.sort(SORTERS[sort]);
    return map;
  }, [board, sort, filters]);

  const dnd = useBoardDnd({
    tasks: board?.tasks ?? [],
    manualOrder: sort === 'position' && !filtersOn,
    onMove: (taskId, columnId, index, others) => {
      setBoard((b) => {
        const col = b.columns.find((c) => c.id === columnId);
        const moving = b.tasks.find((t) => t.id === taskId);
        const list = [...others];
        list.splice(index, 0, { ...moving, column_id: col.id, is_done: col.is_done, column_name: col.name });
        const updated = new Map(list.map((t, i) => [t.id, { ...t, position: i }]));
        return { ...b, tasks: b.tasks.map((t) => updated.get(t.id) ?? t) };
      });
      act(api.post(`/tasks/${taskId}/move`, { column_id: columnId, position: index }));
    },
  });

  if (!board) return <div className="loading">Cargando tablero…</div>;
  const { project, columns, tasks, access } = board;
  const canEdit = access !== 'read';
  const canManage = canManageProject(currentUser, project);

  const cardActions = {
    open: (taskId) => setParams({ task: String(taskId) }),
    remove: async (t) => {
      if (await confirm({ title: 'Eliminar tarea', message: `Se va a eliminar "${t.title}" con sus comentarios y checklist.` })) {
        act(api.del(`/tasks/${t.id}`), 'Tarea eliminada');
      }
    },
    moveTo: (t, columnId) => act(api.post(`/tasks/${t.id}/move`, { column_id: columnId, position: 9999 })),
    complete: (t) => act(api.post(`/tasks/${t.id}/complete`), '¡Tarea lista!'),
    reopen: (t) => act(api.post(`/tasks/${t.id}/reopen`)),
  };

  const columnActions = {
    onQuickAdd: (columnId, data) => act(api.post('/tasks', { project_id: project.id, column_id: columnId, ...data })),
    onOpenCreate: setCreatingIn,
    onRename: (col, name) => act(api.patch(`/columns/${col.id}`, { name })),
    onToggleDone: (col) => act(api.patch(`/columns/${col.id}`, { is_done: !col.is_done }),
      col.is_done ? `"${col.name}" ya no cuenta como lista` : `Las tareas en "${col.name}" cuentan como listas`),
    onShift: (col, dir) => {
      const order = columns.map((c) => c.id);
      const i = order.indexOf(col.id);
      [order[i], order[i + dir]] = [order[i + dir], order[i]];
      setBoard((b) => ({ ...b, columns: order.map((cid) => b.columns.find((c) => c.id === cid)) }));
      act(api.post(`/projects/${project.id}/columns/order`, { order }));
    },
    onDelete: async (col, n) => {
      const message = n
        ? `Se va a eliminar la columna "${col.name}" junto con sus ${n} ${n === 1 ? 'tarea' : 'tareas'}.`
        : `Se va a eliminar la columna "${col.name}".`;
      if (await confirm({ title: 'Eliminar columna', message })) act(api.del(`/columns/${col.id}`), 'Columna eliminada');
    },
  };

  async function addColumn(e) {
    e.preventDefault();
    const name = newColumn?.trim();
    setNewColumn(null);
    if (name) await act(api.post(`/projects/${project.id}/columns`, { name }));
  }

  async function deleteProject() {
    const ok = await confirm({ title: 'Eliminar proyecto', message: `Se va a eliminar "${project.name}" con todas sus columnas y tareas.` });
    if (!ok) return;
    try {
      await api.del(`/projects/${project.id}`);
      await refresh();
      notify('Proyecto eliminado');
      navigate('/projects');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="board-page">
      <BoardHeader
        project={project}
        me={currentUser}
        canEdit={canEdit}
        canManage={canManage}
        filters={filters}
        setFilters={setFilters}
        sort={sort}
        setSort={setSort}
        onNewColumn={() => setNewColumn('')}
        onEditProject={() => setEditProject(true)}
        onDeleteProject={deleteProject}
      />

      <div className="columns" onDragEnd={dnd.reset}>
        {columns.map((col, i) => (
          <BoardColumn
            key={col.id}
            column={col}
            index={i}
            columnsCount={columns.length}
            columns={columns}
            tasks={byColumn.get(col.id) ?? []}
            total={tasks.filter((t) => t.column_id === col.id).length}
            filtered={filtersOn}
            canEdit={canEdit}
            members={project.members}
            dnd={dnd}
            cardActions={cardActions}
            {...columnActions}
          />
        ))}

        {newColumn !== null && (
          <form className="column column-new" onSubmit={addColumn}>
            <input
              autoFocus
              className="inline-input"
              maxLength={80}
              placeholder="Nombre de la columna"
              value={newColumn}
              onChange={(e) => setNewColumn(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setNewColumn(null)}
            />
            <div className="row">
              <button className="btn btn-primary sm" disabled={!newColumn.trim()}>Agregar</button>
              <button type="button" className="btn btn-ghost sm" onClick={() => setNewColumn(null)}>Cancelar</button>
            </div>
          </form>
        )}
      </div>

      {(openTaskId || creatingIn) && (
        <TaskModal
          key={openTaskId ?? `new-${creatingIn}`}
          taskId={openTaskId}
          projectId={project.id}
          columns={columns}
          defaultColumnId={creatingIn}
          members={project.members}
          onClose={() => { setCreatingIn(null); setParams({}); }}
          onChanged={load}
          onCreated={(task) => { setCreatingIn(null); load(); setParams({ task: String(task.id) }); }}
        />
      )}

      {editProject && <ProjectModal project={project} onClose={() => setEditProject(false)} onSaved={load} />}
    </div>
  );
}
