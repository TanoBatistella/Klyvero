import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, History, Lock, MessageSquare, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { useConfirm } from '../../context/confirmContext.js';
import { Modal } from '../../components/ui.jsx';
import { DUE_LABEL, dueState, formatDate, timeAgo } from '../../lib/dates.js';
import { AssigneesField, ColumnField, DueField, PriorityField, TagsField } from './fields.jsx';
import Checklist from './Checklist.jsx';
import Comments from './Comments.jsx';
import ActivityLog from './ActivityLog.jsx';

const mergeUsers = (a, b) => [...a, ...b.filter((u) => !a.some((x) => x.id === u.id))];

export default function TaskDetail({ taskId, columns, members, onClose, onChanged }) {
  const { currentUser, notify, refresh } = useApp();
  const confirm = useConfirm();
  const [task, setTask] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tab, setTab] = useState('comments');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const t = await api.get(`/tasks/${taskId}`);
    setTask(t);
    return t;
  }, [taskId]);

  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    load()
      .then((t) => { setTitle(t.title); setDescription(t.description); })
      .catch((e) => { notify(e.message, 'error'); onCloseRef.current(); });
  }, [load, notify]);

  const canEdit = task && task.access !== 'read';

  const run = useCallback(async (fn, okMsg) => {
    setSaving(true);
    try {
      await fn();
      await load();
      onChanged?.();
      refresh();
      if (okMsg) notify(okMsg);
    } catch (err) {
      notify(err.message, 'error');
      load().catch(() => {});
    } finally {
      setSaving(false);
    }
  }, [load, onChanged, refresh, notify]);

  const patch = (fields) => run(() => api.patch(`/tasks/${taskId}`, fields));
  const move = (columnId) => run(() => api.post(`/tasks/${taskId}/move`, { column_id: columnId, position: 9999 }));

  if (!task) {
    return <Modal title="Tarea" onClose={onClose} width={860}><div className="loading">Cargando…</div></Modal>;
  }

  const hasDoneColumn = columns.some((c) => c.is_done);
  const due = dueState(task.due_date, task.is_done);

  function saveTitle() {
    const v = title.trim();
    if (!v) { setTitle(task.title); return notify('El título no puede quedar vacío', 'error'); }
    if (v !== task.title) patch({ title: v });
  }
  function saveDescription() {
    if (description !== task.description) patch({ description });
  }

  async function close() {
    const fields = {};
    if (canEdit && title.trim() && title.trim() !== task.title) fields.title = title.trim();
    if (canEdit && description !== task.description) fields.description = description;
    onClose();
    if (Object.keys(fields).length) {
      try {
        await api.patch(`/tasks/${taskId}`, fields);
        onChanged?.();
      } catch (err) {
        notify(err.message, 'error');
      }
    }
  }

  async function remove() {
    const ok = await confirm({ title: 'Eliminar tarea', message: `Se va a eliminar "${task.title}" con sus comentarios y checklist.` });
    if (!ok) return;
    try {
      await api.del(`/tasks/${taskId}`);
      notify('Tarea eliminada');
      onChanged?.();
      refresh();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <Modal
      title={
        <span className="row tight">
          <span className="muted">{task.project_name}</span>
          <span className="muted">/</span>
          {task.column_name}
          {task.is_done && <span className="done-chip"><CheckCircle2 size={12} /> Lista</span>}
          {!canEdit && <span className="pill pill-dark"><Lock size={11} /> Solo lectura</span>}
        </span>
      }
      onClose={close}
      width={880}
      footer={
        <>
          {canEdit && <button className="btn btn-ghost danger" onClick={remove}><Trash2 size={15} /> Eliminar</button>}
          <span className="grow" />
          <span className="muted small">{saving ? 'Guardando…' : canEdit ? 'Los cambios se guardan automáticamente' : ''}</span>
          {canEdit && (task.is_done
            ? <button className="btn btn-soft" onClick={() => run(() => api.post(`/tasks/${taskId}/reopen`))}><RotateCcw size={15} /> Reabrir</button>
            : hasDoneColumn && (
              <button className="btn btn-primary" onClick={() => run(() => api.post(`/tasks/${taskId}/complete`), '¡Tarea lista!')}>
                <CheckCircle2 size={15} /> Marcar como lista
              </button>
            ))}
        </>
      }
    >
      <div className="task-modal">
        <div className="task-main">
          <textarea
            className="title-input"
            rows={1}
            value={title}
            maxLength={200}
            disabled={!canEdit}
            onChange={(e) => setTitle(e.target.value.replace(/\n/g, ''))}
            onBlur={saveTitle}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
            aria-label="Título"
          />

          <label className="field">
            <span>Descripción</span>
            <textarea
              rows={description ? Math.min(10, description.split('\n').length + 2) : 3}
              placeholder={canEdit ? 'Agregá una descripción más detallada…' : 'Sin descripción'}
              value={description}
              disabled={!canEdit}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={saveDescription}
            />
          </label>

          <Checklist task={task} canEdit={canEdit} run={run} />

          <div className="tabs">
            <button className={`tab ${tab === 'comments' ? 'is-active' : ''}`} onClick={() => setTab('comments')}>
              <MessageSquare size={14} /> Comentarios <span className="count">{task.comments.length}</span>
            </button>
            <button className={`tab ${tab === 'activity' ? 'is-active' : ''}`} onClick={() => setTab('activity')}>
              <History size={14} /> Historial
            </button>
          </div>

          {tab === 'comments'
            ? <Comments task={task} me={currentUser} run={run} />
            : <ActivityLog items={task.activity} />}
        </div>

        <aside className="task-side">
          <ColumnField columns={columns} value={task.column_id} disabled={!canEdit} onChange={move} />
          <PriorityField value={task.priority} disabled={!canEdit} onChange={(v) => v !== task.priority && patch({ priority: v })} />
          <DueField
            value={task.due_date ?? ''}
            disabled={!canEdit}
            hint={due && <span className={`due-hint due-${due}`}>{DUE_LABEL[due]}</span>}
            onChange={(v) => (v || null) !== task.due_date && patch({ due_date: v || null })}
          />
          <AssigneesField
            members={mergeUsers(members, task.assignees)}
            value={task.assignees.map((a) => a.id)}
            disabled={!canEdit}
            onChange={(ids) => patch({ assignee_ids: ids })}
          />
          <TagsField value={task.tags} disabled={!canEdit} onChange={(tags) => patch({ tags })} />
          <div className="task-meta">
            <small>Creada el {formatDate(task.created_at.slice(0, 10))}</small>
            <small>Actualizada {timeAgo(task.updated_at)}</small>
          </div>
        </aside>
      </div>
    </Modal>
  );
}
