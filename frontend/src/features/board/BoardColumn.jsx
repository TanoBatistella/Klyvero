import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { Menu } from '../../components/ui.jsx';
import TaskCard from './TaskCard.jsx';
import QuickAdd from './QuickAdd.jsx';

export default function BoardColumn({
  column, index, columnsCount, columns, tasks, total, filtered, canEdit, members,
  dnd, cardActions, onQuickAdd, onOpenCreate, onRename, onToggleDone, onShift, onDelete,
}) {
  const [renaming, setRenaming] = useState(null);
  const [adding, setAdding] = useState(false);
  const isTarget = dnd.dragId && dnd.target?.columnId === column.id;

  function finishRename(e) {
    e?.preventDefault();
    const name = renaming?.trim();
    setRenaming(null);
    if (name && name !== column.name) onRename(column, name);
  }

  return (
    <section
      className={`column ${isTarget ? 'is-target' : ''} ${column.is_done ? 'is-done-col' : ''}`}
      onDragOver={(e) => dnd.onColumnOver(e, column.id)}
      onDrop={dnd.onDrop}
      aria-label={column.name}
    >
      <header className="column-head">
        {renaming !== null ? (
          <form onSubmit={finishRename} className="grow">
            <input
              autoFocus
              className="inline-input"
              maxLength={80}
              value={renaming}
              onChange={(e) => setRenaming(e.target.value)}
              onBlur={finishRename}
              onKeyDown={(e) => e.key === 'Escape' && setRenaming(null)}
            />
          </form>
        ) : (
          <h3 onDoubleClick={() => canEdit && setRenaming(column.name)} title={canEdit ? 'Doble clic para renombrar' : undefined}>
            {column.is_done && <CheckCircle2 size={15} className="done-icon" />}
            <span className="ellipsis">{column.name}</span>
            <span className="count">{filtered ? `${tasks.length}/${total}` : total}</span>
          </h3>
        )}
        {canEdit && (
          <div className="column-actions">
            <button className="icon-btn boxed" onClick={() => onOpenCreate(column.id)} aria-label={`Nueva tarea detallada en ${column.name}`} title="Nueva tarea con todos los campos">
              <Plus size={16} />
            </button>
            <Menu
              trigger={<button className="icon-btn" aria-label="Opciones de columna"><MoreHorizontal size={16} /></button>}
              items={[
                { label: 'Renombrar', icon: <Pencil size={14} />, onClick: () => setRenaming(column.name) },
                {
                  label: column.is_done ? 'Dejar de contar como "lista"' : 'Contar tareas como "listas"',
                  icon: <CheckCircle2 size={14} />, onClick: () => onToggleDone(column),
                },
                index > 0 && { label: 'Mover a la izquierda', icon: <ArrowLeft size={14} />, onClick: () => onShift(column, -1) },
                index < columnsCount - 1 && { label: 'Mover a la derecha', icon: <ArrowRight size={14} />, onClick: () => onShift(column, 1) },
                columnsCount > 1 && { label: 'Eliminar columna', icon: <Trash2 size={14} />, danger: true, onClick: () => onDelete(column, total) },
              ]}
            />
          </div>
        )}
      </header>

      <div className="column-body">
        {tasks.map((t) => (
          <div key={t.id} className="card-slot">
            {isTarget && dnd.target.overId === t.id && !dnd.target.after && <div className="drop-line" />}
            <TaskCard
              task={t}
              columns={columns}
              canEdit={canEdit}
              actions={cardActions}
              dragging={dnd.dragId === t.id}
              dragHandlers={{
                onDragStart: (e) => dnd.onDragStart(e, t.id),
                onDragOver: (e) => dnd.onCardOver(e, t),
              }}
            />
            {isTarget && dnd.target.overId === t.id && dnd.target.after && <div className="drop-line" />}
          </div>
        ))}
        {isTarget && !dnd.target.overId && tasks.length > 0 && <div className="drop-line end" />}
        {tasks.length === 0 && !adding && (
          <div className="column-empty">
            {filtered && total ? 'Ninguna tarjeta coincide' : canEdit ? 'Arrastrá tarjetas acá o agregá una nueva' : 'Sin tareas'}
          </div>
        )}

        {canEdit && (adding
          ? <QuickAdd members={members} onSubmit={(data) => onQuickAdd(column.id, data)} onClose={() => setAdding(false)} />
          : <button className="add-task" onClick={() => setAdding(true)}><Plus size={15} /> Agregar tarea</button>)}
      </div>
    </section>
  );
}
