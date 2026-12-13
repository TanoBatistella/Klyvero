import { NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronLeft, FolderKanban, LogOut, Settings, Sparkles, Users } from 'lucide-react';
import Logo from '../Logo.jsx';
import { Avatar, Menu } from '../ui.jsx';
import { useApp } from '../../context/appContext.js';
import { timeAgo } from '../../lib/dates.js';

const NAV = [
  { to: '/', label: 'Mi foco', icon: Sparkles, end: true },
  { to: '/projects', label: 'Proyectos', icon: FolderKanban },
  { to: '/calendar', label: 'Calendario', icon: CalendarDays },
  { to: '/team', label: 'Equipo', icon: Users },
  { to: '/settings', label: 'Ajustes', icon: Settings },
];

function latestPerPerson(activity, limit) {
  const seen = new Set();
  return activity.filter((a) => a.user_id && !seen.has(a.user_id) && seen.add(a.user_id)).slice(0, limit);
}

export default function Sidebar({ collapsed, onToggle }) {
  const { activity, projects, currentUser, logout } = useApp();
  const navigate = useNavigate();
  const recent = latestPerPerson(activity, 5);

  return (
    <div className="sidebar-wrap">
      <button
        className="sidebar-toggle"
        onClick={onToggle}
        aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expandir menú' : 'Contraer menú'}
      >
        <ChevronLeft size={15} />
      </button>

      <aside className="sidebar">
        <div className="sidebar-top">
          <Logo />
        </div>

        <nav className="nav">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`} title={collapsed ? label : undefined}>
              <Icon size={18} className="nav-icon" />
              <span className="fade-label">{label}</span>
            </NavLink>
          ))}
        </nav>

        {projects.length > 0 && (
          <div className="side-section">
            <div className="side-title fade-label">Proyectos</div>
            {projects.map((p) => (
              <NavLink
                key={p.id}
                to={`/projects/${p.id}`}
                className={({ isActive }) => `side-project ${isActive ? 'is-active' : ''}`}
                title={collapsed ? p.name : undefined}
              >
                <span className="dot" style={{ background: p.color }} />
                <span className="fade-label ellipsis">{p.name}</span>
              </NavLink>
            ))}
          </div>
        )}

        {recent.length > 0 && (
          <div className="side-section">
            <div className="side-title fade-label">Conversaciones recientes</div>
            {recent.map((a) => (
              <button
                key={a.id}
                className="side-person"
                onClick={() => navigate(`/projects/${a.project_id}?task=${a.task_id}`)}
                title={collapsed ? `${a.user_name} · ${a.task_title}` : undefined}
              >
                <Avatar user={{ name: a.user_name, color: a.user_color }} size={32} />
                <span className="side-text fade-label">
                  <strong className="ellipsis">{a.user_name}</strong>
                  <small>{timeAgo(a.created_at)}</small>
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="sidebar-foot">
          <Menu
            align="left"
            trigger={
              <button className="workspace" title={currentUser?.name}>
                <Avatar user={currentUser} size={34} />
                <span className="side-text fade-label">
                  <strong className="ellipsis">{currentUser?.name}</strong>
                  <small>@{currentUser?.username}{currentUser?.is_admin ? ' · Admin' : ''}</small>
                </span>
              </button>
            }
            items={[
              { label: 'Mi perfil y contraseña', icon: <Settings size={14} />, onClick: () => navigate('/settings') },
              { label: 'Cerrar sesión', icon: <LogOut size={14} />, danger: true, onClick: logout },
            ]}
          />
        </div>
      </aside>
    </div>
  );
}
