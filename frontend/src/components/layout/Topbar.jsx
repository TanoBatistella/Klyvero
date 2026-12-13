import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu as MenuIcon, MessageSquare, Search } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { Avatar, PriorityBadge } from '../ui.jsx';
import { formatShort, timeAgo } from '../../lib/dates.js';

export default function Topbar({ onMenu }) {
  const { currentUser, activity } = useApp();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(null);
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return undefined; }
    const t = setTimeout(() => {
      api.get(`/tasks?q=${encodeURIComponent(q.trim())}`).then(setResults).catch(() => setResults([]));
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (t) => {
    setOpen(null);
    setQ('');
    navigate(`/projects/${t.project_id}?task=${t.id ?? t.task_id}`);
  };

  return (
    <header className="topbar" ref={ref}>
      <button className="menu-toggle" onClick={onMenu} aria-label="Abrir menú">
        <MenuIcon size={20} />
      </button>
      <div className="search">
        <Search size={17} />
        <input
          ref={inputRef}
          placeholder="Buscar tareas, etiquetas…  ( / )"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen('search'); }}
          onFocus={() => setOpen('search')}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { setQ(''); e.currentTarget.blur(); }
            if (e.key === 'Enter' && results[0]) go(results[0]);
          }}
        />
        {open === 'search' && q.trim().length >= 2 && (
          <div className="dropdown search-results">
            {results.length === 0 && <div className="dropdown-empty">Sin resultados</div>}
            {results.slice(0, 8).map((t) => (
              <button key={t.id} className="result" onClick={() => go(t)}>
                <span className="dot" style={{ background: t.project_color }} />
                <span className="result-main">
                  <strong>{t.title}</strong>
                  <small>{t.project_name} · {t.column_name}{t.due_date ? ` · ${formatShort(t.due_date)}` : ''}</small>
                </span>
                <PriorityBadge priority={t.priority} short />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        <div className="relative">
          <button className="icon-btn" onClick={() => setOpen(open === 'activity' ? null : 'activity')} aria-label="Comentarios recientes">
            <MessageSquare size={18} />
          </button>
          {open === 'activity' && (
            <div className="dropdown activity-pop">
              <div className="dropdown-title">Comentarios recientes</div>
              {activity.map((a) => (
                <button key={a.id} className="result" onClick={() => go(a)}>
                  <Avatar user={{ name: a.user_name, color: a.user_color }} size={26} />
                  <span className="result-main">
                    <strong>{a.user_name} <span className="muted">en</span> {a.task_title}</strong>
                    <small className="clamp-1">{a.body}</small>
                  </span>
                  <small className="muted nowrap">{timeAgo(a.created_at)}</small>
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="topbar-user" onClick={() => navigate('/settings')}>
          <Avatar user={currentUser} size={36} />
        </button>
      </div>
    </header>
  );
}
