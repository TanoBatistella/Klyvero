import {
  AlignLeft, ArrowRight, CalendarDays, CheckCircle2, CheckSquare, MessageSquare, MoreHorizontal, Pencil, RotateCcw, Trash2,
} from 'lucide-react';
import { AvatarStack, Menu, PriorityBadge } from '../../components/ui.jsx';
import { DUE_LABEL, dueState, formatShort } from '../../lib/dates.js';

export default function TaskCard({ task, columns, canEdit, actions, dragHandlers, dragging }) {
  const due = dueState(task.due_date, task.is_done);
  const checklistComplete = task.checklist_total > 0 && task.checklist_done === task.checklist_total;
  const otherColumns = columns.filter((c) => c.id !== task.column_id);

  const menu = canEdit ? [
    { label: 'Abrir', icon: <Pencil size={14} />, onClick: () => actions.open(task.id) },
    task.is_done
      ? { label: 'Reabrir', icon: <RotateCcw size={14} />, onClick: () => actions.reopen(task) }
      : { label: 'Marcar como lista', icon: <CheckCircle2 size={14} />, onClick: () => actions.complete(task) },
    ...otherColumns.map((c) => ({
      label: `Mover a ${c.name}`, icon: <ArrowRight size={14} />, onClick: () => actions.moveTo(task, c.id),
    })),
    { label: 'Eliminar', icon: <Trash2 size={14} />, danger: true, onClick: () => actions.remove(task) },
  ] : [{ label: 'Abrir', icon: <Pencil size={14} />, onClick: () => actions.open(task.id) }];

  return (
    <article
      className={`card prio-border-${task.priority} ${dragging ? 'is-dragging' : ''} ${task.is_done ? 'is-done' : ''} ${canEdit ? '' : 'is-locked'}`}
      draggable={canEdit}
      {...(canEdit ? dragHandlers : {})}
      onClick={() => actions.open(task.id)}
      onKeyDown={(e) => e.key === 'Enter' && actions.open(task.id)}
      tabIndex={0}
      aria-label={task.title}
    >
      <div className="card-head">
        <div className="row tight">
          <PriorityBadge priority={task.priority} />
          {task.is_done && <span className="done-chip"><CheckCircle2 size={12} /> Lista</span>}
        </div>
        <Menu
          trigger={<button className="icon-btn sm" aria-label="Opciones de la tarea"><MoreHorizontal size={16} /></button>}
          items={menu}
        />
      </div>

      <h4 className="card-title">{task.title}</h4>

      {task.tags.length > 0 && (
        <div className="card-tags">
          {task.tags.slice(0, 3).map((t) => <span key={t} className="card-tag">{t}</span>)}
          {task.tags.length > 3 && <span className="card-tag muted">+{task.tags.length - 3}</span>}
        </div>
      )}

      {task.description && <p className="card-desc">{task.description}</p>}

      <div className="card-foot">
        <div className="card-badges">
          {task.due_date && (
            <span className={`card-due ${due ? `due-${due}` : ''} ${task.is_done ? 'due-done' : ''}`} title={due ? DUE_LABEL[due] : 'Fecha límite'}>
              <CalendarDays size={12} /> {formatShort(task.due_date)}
            </span>
          )}
          {task.checklist_total > 0 && (
            <span className={`card-stat ${checklistComplete ? 'is-complete' : ''}`} title="Checklist">
              <CheckSquare size={13} /> {task.checklist_done}/{task.checklist_total}
            </span>
          )}
          {task.comment_count > 0 && (
            <span className="card-stat" title="Comentarios"><MessageSquare size={13} /> {task.comment_count}</span>
          )}
          {task.description && !task.tags.length && task.checklist_total === 0 && task.comment_count === 0 && (
            <span className="card-stat" title="Tiene descripción"><AlignLeft size={13} /></span>
          )}
        </div>
        {task.assignees.length > 0
          ? <AvatarStack users={task.assignees} max={3} size={24} />
          : <span className="muted small">Sin asignar</span>}
      </div>

      {task.checklist_total > 0 && !task.is_done && (
        <div className="card-progress" aria-hidden="true">
          <div style={{ width: `${(task.checklist_done / task.checklist_total) * 100}%` }} />
        </div>
      )}
    </article>
  );
}
