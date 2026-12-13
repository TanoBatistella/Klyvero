import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { Avatar, Modal } from '../../components/ui.jsx';
import { PALETTE } from '../../lib/constants.js';

export default function ProjectModal({ project, onClose, onSaved }) {
  const { users, currentUser, notify, refresh } = useApp();
  const [form, setForm] = useState({
    name: project?.name ?? '',
    description: project?.description ?? '',
    color: project?.color ?? PALETTE[0],
    is_public: project?.is_public ?? true,
    member_ids: project ? project.members.map((m) => m.id) : currentUser ? [currentUser.id] : [],
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const ownerId = project?.owner_id ?? currentUser?.id;
  const toggle = (id) => id !== ownerId && set('member_ids', form.member_ids.includes(id) ? form.member_ids.filter((x) => x !== id) : [...form.member_ids, id]);

  async function save(e) {
    e?.preventDefault();
    try {
      const saved = project
        ? await api.patch(`/projects/${project.id}`, form)
        : await api.post('/projects', form);
      notify(project ? 'Proyecto actualizado' : 'Proyecto creado');
      await refresh();
      onSaved?.(saved);
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <Modal
      title={project ? 'Editar proyecto' : 'Nuevo proyecto'}
      onClose={onClose}
      footer={
        <>
          <span className="grow" />
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={!form.name.trim()}>{project ? 'Guardar' : 'Crear proyecto'}</button>
        </>
      }
    >
      <form className="stack" onSubmit={save}>
        <label className="field">
          <span>Nombre</span>
          <input autoFocus maxLength={140} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Ej: Lanzamiento Q2" />
        </label>
        <label className="field">
          <span>Descripción</span>
          <textarea rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        <div className="field">
          <span>Color</span>
          <div className="swatches">
            {PALETTE.map((c) => (
              <button type="button" key={c} className={`swatch ${form.color === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => set('color', c)} aria-label={c} />
            ))}
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={form.is_public} onChange={(e) => set('is_public', e.target.checked)} />
          Proyecto público (todo el equipo puede verlo y comentar; solo los miembros editan)
        </label>
        <div className="field">
          <span>Miembros · pueden editar tareas</span>
          <div className="assignee-list grid-2">
            {users.map((u) => (
              <button
                type="button"
                key={u.id}
                className={`assignee ${form.member_ids.includes(u.id) || u.id === ownerId ? 'is-active' : ''}`}
                onClick={() => toggle(u.id)}
                title={u.id === ownerId ? 'Dueño del proyecto' : undefined}
              >
                <Avatar user={u} size={22} /> <span className="ellipsis">{u.name}</span>
                {u.id === ownerId && <small className="muted">dueño</small>}
              </button>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
