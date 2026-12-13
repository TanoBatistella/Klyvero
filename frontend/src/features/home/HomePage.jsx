import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, CheckSquare, Flag, Sparkles } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { Avatar, AvatarStack, ProgressBar } from '../../components/ui.jsx';
import { daysFromToday, friendlyDate, timeAgo } from '../../lib/dates.js';
import { PRIORITY } from '../../lib/constants.js';

const GROUPS = [
  { key: 'overdue', title: 'Atrasadas', hint: 'Ya pasó la fecha', test: (n) => n !== null && n < 0 },
  { key: 'today', title: 'Para hoy', hint: 'Vencen hoy', test: (n) => n === 0 },
  { key: 'week', title: 'Próximos días', hint: 'Esta semana', test: (n) => n !== null && n > 0 && n <= 7 },
  { key: 'later', title: 'Más adelante', hint: 'Sin apuro o sin fecha', test: (n) => n === null || n > 7 },
];

export default function HomePage() {
  const { currentUser, projects, activity, notify, refresh } = useApp();
  const navigate = useNavigate();
  const [mine, setMine] = useState(null);
  const [stats, setStats] = useState(null);
  const [justDone, setJustDone] = useState([]);

  const load = useCallback(async () => {
    const [tasks, dash] = await Promise.all([
      api.get(`/tasks?assignee=${currentUser.id}&open=1`),
      api.get('/dashboard'),
    ]);
    setMine(tasks);
    setStats(dash.stats);
  }, [currentUser.id]);

  useEffect(() => { load().catch((e) => notify(e.message, 'error')); }, [load, projects, notify]);

  const groups = useMemo(() => {
    if (!mine) return [];
    const sorted = [...mine].sort((a, b) =>
      (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || PRIORITY[b.priority].rank - PRIORITY[a.priority].rank);
    return GROUPS.map((g) => ({
      ...g, items: sorted.filter((t) => g.test(t.due_date ? daysFromToday(t.due_date) : null)),
    }));
  }, [mine]);

  async function complete(task) {
    setJustDone((d) => [...d, task.id]);
    try {
      await api.post(`/tasks/${task.id}/complete`);
      notify(`"${task.title}" lista ✓`);
      setTimeout(() => { load(); refresh(); setJustDone((d) => d.filter((x) => x !== task.id)); }, 450);
    } catch (err) {
      setJustDone((d) => d.filter((x) => x !== task.id));
      notify(err.message, 'error');
    }
  }

  const count = (key) => groups.find((g) => g.key === key)?.items.length ?? 0;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Buen día' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{greet}, {currentUser.name.split(' ')[0]}</h1>
          <p className="muted">{mine ? summary(count('overdue'), count('today'), mine.length) : 'Cargando tu día…'}</p>
        </div>
      </header>

      <div className="home-grid">
        <section className="focus">
          <div className="panel-head">
            <h3><Sparkles size={16} /> Mi foco</h3>
            <small className="muted">Tus tareas abiertas, ordenadas por urgencia</small>
          </div>
          {mine && mine.length === 0 && (
            <div className="panel empty-focus">
              <Check size={28} />
              <strong>No tenés tareas pendientes</strong>
              <p className="muted">Entrá a un proyecto para tomar algo nuevo.</p>
              <Link to="/projects" className="btn btn-soft">Ver proyectos</Link>
            </div>
          )}
          {groups.filter((g) => g.items.length).map((g) => (
            <div key={g.key} className={`focus-group focus-${g.key}`}>
              <div className="focus-title">
                <strong>{g.title}</strong>
                <span className="count">{g.items.length}</span>
                <small className="muted">{g.hint}</small>
              </div>
              <ul>
                {g.items.map((t) => (
                  <li key={t.id} className={`focus-item ${justDone.includes(t.id) ? 'is-leaving' : ''}`}>
                    <button className="focus-check" onClick={() => complete(t)} aria-label={`Marcar "${t.title}" como lista`} title="Marcar como lista">
                      <Check size={14} />
                    </button>
                    <button className="focus-main" onClick={() => navigate(`/projects/${t.project_id}?task=${t.id}`)}>
                      <span className="focus-name">{t.title}</span>
                      <span className="focus-meta">
                        <span className="dot" style={{ background: t.project_color }} /> {t.project_name}
                        <span className="sep">·</span> {t.column_name}
                        {t.checklist_total > 0 && <><span className="sep">·</span><CheckSquare size={12} /> {t.checklist_done}/{t.checklist_total}</>}
                      </span>
                    </button>
                    {t.priority === 'high' && <Flag size={14} className="focus-flag" aria-label="Prioridad alta" />}
                    <span className={`focus-date focus-date-${g.key}`}>{t.due_date ? friendlyDate(t.due_date) : '—'}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <aside className="home-side">
          <section className="panel pulse">
            <div className="panel-head"><h3>Pulso del equipo</h3></div>
            <div className="pulse-grid">
              <Pulse value={stats ? stats.total - stats.done : '–'} label="abiertas" />
              <Pulse value={stats?.done_week ?? '–'} label="listas esta semana" tone="ok" />
              <Pulse value={stats?.due_week ?? '–'} label="vencen en 7 días" tone="warn" />
              <Pulse value={stats?.overdue ?? '–'} label="atrasadas" tone="bad" />
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h3>Proyectos</h3>
              <Link to="/projects" className="link">Ver todos</Link>
            </div>
            <div className="proj-mini">
              {projects.map((p) => (
                <Link key={p.id} to={`/projects/${p.id}`} className="proj-mini-row">
                  <span className="dot lg" style={{ background: p.color }} />
                  <span className="grow ellipsis">{p.name}</span>
                  <AvatarStack users={p.members} max={3} size={20} />
                  <ProgressBar value={p.task_count ? p.done_count / p.task_count : 0} height={5} />
                </Link>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><h3>Conversaciones</h3></div>
            {activity.length === 0 && <p className="muted small">Todavía no hay comentarios.</p>}
            <ul className="activity">
              {activity.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <Avatar user={{ name: a.user_name ?? '?', color: a.user_color ?? '#8a96a5' }} size={28} />
                  <div className="grow">
                    <p><strong>{a.user_name?.split(' ')[0]}</strong> en <Link to={`/projects/${a.project_id}?task=${a.task_id}`}>{a.task_title}</Link></p>
                    <small className="muted clamp-1">“{a.body}” · {timeAgo(a.created_at)}</small>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

function summary(overdue, today, total) {
  if (!total) return 'Tenés el día libre. ¡Buen momento para planificar!';
  const parts = [];
  if (today) parts.push(`${today} para hoy`);
  if (overdue) parts.push(`${overdue} atrasada${overdue > 1 ? 's' : ''}`);
  return parts.length
    ? `Tenés ${parts.join(' y ')}. Arrancá por ahí.`
    : `Tenés ${total} tarea${total > 1 ? 's' : ''} en marcha y nada urgente.`;
}

function Pulse({ value, label, tone = '' }) {
  return (
    <div className={`pulse-item pulse-${tone}`}>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}
