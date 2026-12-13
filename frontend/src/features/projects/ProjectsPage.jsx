import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Globe, Lock, Plus } from 'lucide-react';
import { useApp } from '../../context/appContext.js';
import { AvatarStack, ProgressBar } from '../../components/ui.jsx';
import ProjectModal from './ProjectModal.jsx';

export default function Projects() {
  const { projects } = useApp();
  const [creating, setCreating] = useState(false);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Proyectos</h1>
          <p className="muted">{projects.length} proyectos activos</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Nuevo proyecto</button>
      </header>

      <div className="project-grid">
        {projects.map((p) => {
          const progress = p.task_count ? p.done_count / p.task_count : 0;
          return (
            <Link key={p.id} to={`/projects/${p.id}`} className="project-card">
              <div className="project-card-top">
                <span className="project-icon sm" style={{ background: p.color }}><FolderKanban size={18} /></span>
                <span className={`pill ${p.is_public ? '' : 'pill-dark'}`}>
                  {p.is_public ? <Globe size={11} /> : <Lock size={11} />} {p.is_public ? 'Público' : 'Privado'}
                </span>
              </div>
              <h3>{p.name}</h3>
              <p className="muted clamp-2">{p.description || 'Sin descripción'}</p>
              <div className="project-card-progress">
                <small>{p.done_count} de {p.task_count} tareas</small>
                <small>{Math.round(progress * 100)}%</small>
              </div>
              <ProgressBar value={progress} height={6} />
              <AvatarStack users={p.members} max={4} size={28} />
            </Link>
          );
        })}
        <button className="project-card project-card-new" onClick={() => setCreating(true)}>
          <Plus size={26} />
          <span>Crear proyecto</span>
        </button>
      </div>

      {creating && <ProjectModal onClose={() => setCreating(false)} />}
    </div>
  );
}
