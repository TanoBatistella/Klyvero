import { useCallback, useEffect, useRef, useState } from 'react';
import { Flag, X } from 'lucide-react';
import { PRIORITY } from '../lib/constants.js';
import { initials } from '../lib/text.js';

export function Avatar({ user, size = 26, ring = false }) {
  if (!user) return null;
  return (
    <span
      className={`avatar ${ring ? 'avatar-ring' : ''}`}
      title={user.name}
      style={{ width: size, height: size, background: user.color, fontSize: size * 0.4 }}
    >
      {initials(user.name)}
    </span>
  );
}

export function AvatarStack({ users = [], max = 3, size = 30 }) {
  const shown = users.slice(0, max);
  const rest = users.length - shown.length;
  return (
    <div className="avatar-stack">
      {shown.map((u) => <Avatar key={u.id} user={u} size={size} ring />)}
      {rest > 0 && <span className="avatar avatar-ring avatar-more" style={{ width: size, height: size }}>+{rest}</span>}
    </div>
  );
}

export function PriorityBadge({ priority, short }) {
  const p = PRIORITY[priority] ?? PRIORITY.medium;
  return (
    <span className={`prio prio-${priority}`}>
      <Flag size={11} strokeWidth={2.4} />
      {short ? p.short : p.label}
    </span>
  );
}

const EXIT_MS = 160;
const openModals = [];

export function Modal({ title, onClose, children, width = 560, footer }) {
  const [closing, setClosing] = useState(false);
  const requestClose = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, EXIT_MS);
  }, [onClose]);

  const idRef = useRef(Symbol('modal'));

  useEffect(() => {
    const id = idRef.current;
    openModals.push(id);
    return () => openModals.splice(openModals.indexOf(id), 1);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || openModals[openModals.length - 1] !== idRef.current) return;
      e.stopImmediatePropagation();
      requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  return (
    <div
      className={`overlay ${closing ? 'is-closing' : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && requestClose()}
    >
      <div className="modal" style={{ maxWidth: width }} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <header className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={requestClose} aria-label="Cerrar"><X size={18} /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{typeof footer === 'function' ? footer(requestClose) : footer}</footer>}
      </div>
    </div>
  );
}

export function Menu({ trigger, items, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="menu" ref={ref} onClick={(e) => e.stopPropagation()}>
      <span onClick={() => setOpen((o) => !o)}>{trigger}</span>
      {open && (
        <div className={`menu-pop menu-${align}`}>
          {items.filter(Boolean).map((it) => (
            <button
              key={it.label}
              className={`menu-item ${it.active ? 'is-active' : ''} ${it.danger ? 'is-danger' : ''}`}
              onClick={() => { setOpen(false); it.onClick(); }}
            >
              {it.icon}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProgressBar({ value, height = 8 }) {
  return (
    <div className="progress" style={{ height }}>
      <div className="progress-fill" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}
