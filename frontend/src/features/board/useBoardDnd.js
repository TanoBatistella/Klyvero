import { useState } from 'react';

const byPosition = (a, b) => a.position - b.position || a.id - b.id;

export function useBoardDnd({ tasks, manualOrder, onMove }) {
  const [dragId, setDragId] = useState(null);
  const [target, setTarget] = useState(null);

  const columnWithout = (colId, excludeId) =>
    tasks.filter((t) => t.column_id === colId && t.id !== excludeId).sort(byPosition);

  const reset = () => { setDragId(null); setTarget(null); };

  return {
    dragId,
    target,
    reset,
    onDragStart(e, id) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(id));
      setDragId(id);
    },
    onCardOver(e, task) {
      if (!dragId) return;
      e.preventDefault();
      e.stopPropagation();
      const list = columnWithout(task.column_id, dragId);
      if (!manualOrder) {
        setTarget({ columnId: task.column_id, index: list.length });
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;
      const idx = list.findIndex((t) => t.id === task.id);
      if (idx >= 0) setTarget({ columnId: task.column_id, index: idx + (after ? 1 : 0), overId: task.id, after });
    },
    onColumnOver(e, colId) {
      if (!dragId) return;
      e.preventDefault();
      if (target?.columnId === colId && target.overId) return;
      setTarget({ columnId: colId, index: columnWithout(colId, dragId).length });
    },
    onDrop(e) {
      e.preventDefault();
      const id = dragId;
      const t = target;
      reset();
      if (!id || !t) return;
      const moving = tasks.find((x) => x.id === id);
      if (moving.column_id === t.columnId) {
        const current = tasks.filter((x) => x.column_id === t.columnId).sort(byPosition).findIndex((x) => x.id === id);
        if (current === t.index) return;
      }
      onMove(id, t.columnId, t.index, columnWithout(t.columnId, id));
    },
  };
}
