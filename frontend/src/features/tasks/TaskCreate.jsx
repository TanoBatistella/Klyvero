import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { Modal } from '../../components/ui.jsx';
import { AssigneesField, ColumnField, DueField, PriorityField, TagsField } from './fields.jsx';

export default function TaskCreate({ projectId, columns, defaultColumnId, members, onClose, onCreated }) {
  const { notify, refresh } = useApp();
  const [form, setForm] = useState({
    title: '', description: '', priority: 'medium', due_date: '', tags: [], assignee_ids: [],
    column_id: defaultColumnId ?? columns[0]?.id,
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function create(e) {
    e?.preventDefault();
    if (!form.title.trim()) return notify('El título es obligatorio', 'error');
    setSaving(true);
    try {
      const task = await api.post('/tasks', { ...form, project_id: projectId, due_date: form.due_date || null });
      notify('Tarea creada');
      refresh();
      onCreated(task);
    } catch (err) {
      notify(err.message, 'error');
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Nueva tarea"
      onClose={onClose}
      width={720}
      footer={
        <>
          <span className="grow" />
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={create} disabled={saving || !form.title.trim()}>
            {saving ? 'Creando…' : 'Crear tarea'}
          </button>
        </>
      }
    >
      <form className="task-modal" onSubmit={create}>
        <div className="task-main">
          <input
            className="title-input"
            placeholder="Título de la tarea"
            value={form.title}
            maxLength={200}
            onChange={(e) => set('title', e.target.value)}
            autoFocus
          />
          <label className="field">
            <span>Descripción</span>
            <textarea rows={5} placeholder="Agregá detalles…" value={form.description} onChange={(e) => set('description', e.target.value)} />
          </label>
          <p className="muted small">Después de crearla vas a poder agregar checklist y comentarios.</p>
          <button hidden />
        </div>
        <aside className="task-side">
          <ColumnField columns={columns} value={form.column_id} onChange={(v) => set('column_id', v)} />
          <PriorityField value={form.priority} onChange={(v) => set('priority', v)} />
          <DueField value={form.due_date} onChange={(v) => set('due_date', v)} />
          <AssigneesField members={members} value={form.assignee_ids} onChange={(v) => set('assignee_ids', v)} />
          <TagsField value={form.tags} onChange={(v) => set('tags', v)} />
        </aside>
      </form>
    </Modal>
  );
}
