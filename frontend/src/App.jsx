import { useCallback, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar.jsx';
import Topbar from './components/layout/Topbar.jsx';
import HomePage from './features/home/HomePage.jsx';
import ProjectsPage from './features/projects/ProjectsPage.jsx';
import BoardPage from './features/board/BoardPage.jsx';
import CalendarPage from './features/calendar/CalendarPage.jsx';
import TeamPage from './features/team/TeamPage.jsx';
import SettingsPage from './features/account/SettingsPage.jsx';
import LoginPage from './features/account/LoginPage.jsx';
import { useApp } from './context/appContext.js';

export default function App() {
  const { me, authChecked, error, loaded, toast, refresh } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('klyvero:collapsed') === '1');

  const toggle = () => setCollapsed((c) => {
    localStorage.setItem('klyvero:collapsed', c ? '0' : '1');
    return !c;
  });

  const toastEl = toast && <div key={toast.id} className={`toast toast-${toast.kind}`} role="status">{toast.message}</div>;

  if (!authChecked) return <div className="loading">Cargando…</div>;
  if (!me) return <>{error ? <ConnectionError error={error} /> : <LoginPage />}{toastEl}</>;

  return (
    <div className={`shell ${collapsed ? 'is-collapsed' : ''}`}>
      <Sidebar collapsed={collapsed} onToggle={toggle} mobileOpen={mobileOpen} onMobileClose={closeMobile} />
      <main className="main">
        <Topbar onMenu={() => setMobileOpen(true)} />
        {error ? (
          <ConnectionError error={error} onRetry={refresh} />
        ) : !loaded ? (
          <div className="loading">Cargando…</div>
        ) : (
          <div className="page-enter" key={location.pathname}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:id" element={<BoardPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        )}
      </main>
      {toastEl}
    </div>
  );
}

function ConnectionError({ error, onRetry }) {
  return (
    <div className="panel empty-state">
      <h2>No se pudo conectar con la API</h2>
      <p>{error}</p>
      <p className="muted">Verificá que PostgreSQL y el backend estén corriendo (ver README).</p>
      <button className="btn btn-primary" onClick={onRetry ?? (() => window.location.reload())}>Reintentar</button>
    </div>
  );
}
