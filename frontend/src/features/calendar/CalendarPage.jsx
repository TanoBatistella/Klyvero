import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { toISODate } from '../../lib/dates.js';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const monthFmt = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' });

export default function Calendar() {
  const { projects, users } = useApp();
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [tasks, setTasks] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [assignee, setAssignee] = useState('');

  const days = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(1 - ((start.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [cursor]);

  useEffect(() => {
    const qs = new URLSearchParams({ from: toISODate(days[0]), to: toISODate(days[41]) });
    if (projectId) qs.set('project_id', projectId);
    if (assignee) qs.set('assignee', assignee);
    api.get(`/tasks?${qs}`).then(setTasks).catch(() => setTasks([]));
  }, [days, projectId, assignee, projects]);

  const byDay = useMemo(() => {
    const m = {};
    for (const t of tasks) (m[t.due_date] ??= []).push(t);
    return m;
  }, [tasks]);

  const shift = (n) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  const today = toISODate(new Date());

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="capitalize">{monthFmt.format(cursor)}</h1>
          <p className="muted">Fechas límite de todas las tareas</p>
        </div>
        <div className="row">
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Todos los proyectos</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="">Todo el equipo</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <button className="btn btn-soft" onClick={() => shift(-1)} aria-label="Mes anterior"><ChevronLeft size={16} /></button>
          <button className="btn btn-soft" onClick={() => { const d = new Date(); d.setDate(1); setCursor(d); }}>Hoy</button>
          <button className="btn btn-soft" onClick={() => shift(1)} aria-label="Mes siguiente"><ChevronRight size={16} /></button>
        </div>
      </header>

      <div className="calendar panel">
        {WEEKDAYS.map((w) => <div key={w} className="cal-weekday">{w}</div>)}
        {days.map((d) => {
          const iso = toISODate(d);
          const list = byDay[iso] ?? [];
          return (
            <div key={iso} className={`cal-day ${d.getMonth() !== cursor.getMonth() ? 'is-out' : ''} ${iso === today ? 'is-today' : ''}`}>
              <span className="cal-num">{d.getDate()}</span>
              {list.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  className={`cal-task prio-border-${t.priority} ${t.is_done ? 'is-done' : ''}`}
                  onClick={() => navigate(`/projects/${t.project_id}?task=${t.id}`)}
                  title={`${t.title} · ${t.project_name}`}
                >
                  <span className="dot" style={{ background: t.project_color }} />
                  <span className="ellipsis">{t.title}</span>
                </button>
              ))}
              {list.length > 3 && <small className="muted">+{list.length - 3} más</small>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
