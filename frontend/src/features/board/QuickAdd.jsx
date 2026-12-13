import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Flag, Hash, X } from 'lucide-react';
import { Avatar } from '../../components/ui.jsx';
import { PRIORITY } from '../../lib/constants.js';
import { friendlyDate } from '../../lib/dates.js';
import { parseQuickAdd } from '../../lib/quickAdd.js';

export default function QuickAdd({ members, onSubmit, onClose }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => parseQuickAdd(text, { members }), [text, members]);
  const formRef = useRef(null);

  useEffect(() => {
    formRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [parsed.chips.length]);

  async function submit(e) {
    e.preventDefault();
    if (!parsed.title || busy) return;
    setBusy(true);
    const { title, priority, due_date, assignee_ids, tags } = parsed;
    const ok = await onSubmit({ title, ...(priority && { priority }), due_date, assignee_ids, tags });
    setBusy(false);
    if (ok !== false) setText('');
  }

  return (
    <form className="quick-add" onSubmit={submit} ref={formRef}>
      <textarea
        autoFocus
        rows={2}
        maxLength={300}
        placeholder="¿Qué hay que hacer?"
        value={text}
        onChange={(e) => setText(e.target.value.replace(/\n/g, ''))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit(e);
          if (e.key === 'Escape') onClose();
        }}
        aria-label="Título de la nueva tarea"
      />
      {parsed.chips.length > 0 && (
        <div className="qa-chips" aria-live="polite">
          {parsed.chips.map((c) => <Chip key={`${c.type}-${c.value.id ?? c.value}`} chip={c} />)}
        </div>
      )}
      <div className="qa-foot">
        <span className="qa-hint" title="Atajos de carga rápida">
          <b>!alta</b> <b>@persona</b> <b>#etiqueta</b> <b>/viernes</b>
        </span>
        <button type="button" className="icon-btn sm" onClick={onClose} aria-label="Cerrar"><X size={15} /></button>
        <button className="btn btn-primary sm" disabled={!parsed.title || busy}>Agregar</button>
      </div>
    </form>
  );
}

function Chip({ chip }) {
  switch (chip.type) {
    case 'priority':
      return <span className={`qa-chip prio-${chip.value}`}><Flag size={11} /> {PRIORITY[chip.value].short}</span>;
    case 'assignee':
      return <span className="qa-chip"><Avatar user={chip.value} size={16} /> {chip.value.name.split(' ')[0]}</span>;
    case 'tag':
      return <span className="qa-chip"><Hash size={11} /> {chip.value}</span>;
    case 'due':
      return <span className="qa-chip"><CalendarDays size={11} /> {friendlyDate(chip.value)}</span>;
    default:
      return null;
  }
}
