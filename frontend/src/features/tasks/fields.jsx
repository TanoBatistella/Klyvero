import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { Avatar } from '../../components/ui.jsx';
import { PRIORITY } from '../../lib/constants.js';


export function ColumnField({ columns, value, onChange, disabled }) {
  return (
    <label className="field">
      <span>Estado</span>
      <select value={value ?? ''} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))}>
        {columns.map((c) => <option key={c.id} value={c.id}>{c.name}{c.is_done ? ' ✓' : ''}</option>)}
      </select>
    </label>
  );
}

export function PriorityField({ value, onChange, disabled }) {
  return (
    <div className="field">
      <span>Prioridad</span>
      <div className="seg">
        {Object.entries(PRIORITY).map(([k, p]) => (
          <button type="button" key={k} disabled={disabled} className={`seg-btn prio-seg-${k} ${value === k ? 'is-active' : ''}`} onClick={() => onChange(k)}>
            {p.short}
          </button>
        ))}
      </div>
    </div>
  );
}

export function DueField({ value, onChange, disabled, hint }) {
  return (
    <div className="field">
      <span>Fecha límite {hint}</span>
      <div className="row nowrap-row">
        <input type="date" className="grow" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
        {value && !disabled && (
          <button type="button" className="icon-btn sm" onClick={() => onChange('')} aria-label="Quitar fecha"><X size={14} /></button>
        )}
      </div>
    </div>
  );
}

export function AssigneesField({ members, value, onChange, disabled }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="field">
      <span>Responsables</span>
      <div className="assignee-list">
        {members.map((u) => (
          <button type="button" key={u.id} disabled={disabled} className={`assignee ${value.includes(u.id) ? 'is-active' : ''}`} onClick={() => toggle(u.id)}>
            <Avatar user={u} size={22} /> <span className="ellipsis">{u.name}</span>
            {value.includes(u.id) && <CheckCircle2 size={14} className="assignee-check" />}
          </button>
        ))}
        {members.length === 0 && <small className="muted">El proyecto no tiene miembros.</small>}
      </div>
    </div>
  );
}

export function TagsField({ value, onChange, disabled }) {
  const [input, setInput] = useState('');
  const add = () => {
    const t = input.trim().replace(/,$/, '').slice(0, 30);
    setInput('');
    if (t && !value.includes(t)) onChange([...value, t]);
  };
  return (
    <div className="field">
      <span>Etiquetas</span>
      <div className="tags">
        {value.map((t) => (
          <span key={t} className="tag">
            {t}
            {!disabled && <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Quitar ${t}`}>×</button>}
          </span>
        ))}
        {!disabled && value.length < 12 && (
          <input
            className="tag-input"
            placeholder="+ etiqueta"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }}
            onBlur={add}
          />
        )}
      </div>
    </div>
  );
}
