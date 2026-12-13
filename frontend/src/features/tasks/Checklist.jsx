import { useState } from 'react';
import { CheckSquare, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api.js';
import { ProgressBar } from '../../components/ui.jsx';

export default function Checklist({ task, canEdit, run }) {
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const items = task.checklist;
  const done = items.filter((i) => i.done).length;

  if (!items.length && !canEdit) return null;

  async function add(e) {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    setText('');
    await run(() => api.post(`/tasks/${task.id}/checklist`, { text: v }));
  }

  return (
    <section className="checklist">
      <div className="section-head">
        <h5><CheckSquare size={15} /> Checklist</h5>
        {items.length > 0 && <small className="muted">{done}/{items.length}</small>}
      </div>
      {items.length > 0 && <ProgressBar value={done / items.length} height={6} />}
      <ul>
        {items.map((it) => (
          <ChecklistItem key={`${it.id}:${it.text}`} item={it} canEdit={canEdit} run={run} />
        ))}
      </ul>
      {canEdit && (adding ? (
        <form className="checklist-add" onSubmit={add}>
          <input
            autoFocus
            value={text}
            maxLength={300}
            placeholder="Nuevo ítem… (Enter para agregar)"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setAdding(false))}
          />
          <button className="btn btn-primary" disabled={!text.trim()}>Agregar</button>
          <button type="button" className="icon-btn" onClick={() => setAdding(false)} aria-label="Cancelar"><X size={16} /></button>
        </form>
      ) : (
        <button className="add-task left" onClick={() => setAdding(true)}><Plus size={15} /> Agregar ítem</button>
      ))}
    </section>
  );
}

function ChecklistItem({ item, canEdit, run }) {
  const [text, setText] = useState(item.text);

  const save = () => {
    const v = text.trim();
    if (!v) return setText(item.text);
    if (v !== item.text) run(() => api.patch(`/checklist/${item.id}`, { text: v }));
  };

  return (
    <li className={`check-item ${item.done ? 'is-done' : ''}`}>
      <input
        type="checkbox"
        checked={item.done}
        disabled={!canEdit}
        onChange={(e) => run(() => api.patch(`/checklist/${item.id}`, { done: e.target.checked }))}
        aria-label={item.text}
      />
      <input
        className="check-text"
        value={text}
        disabled={!canEdit}
        maxLength={300}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      {canEdit && (
        <button className="icon-btn sm" onClick={() => run(() => api.del(`/checklist/${item.id}`))} aria-label="Eliminar ítem">
          <Trash2 size={13} />
        </button>
      )}
    </li>
  );
}
