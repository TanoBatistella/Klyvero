import { Link } from 'react-router-dom';
import {
  ArrowUpDown, Check, ChevronRight, Filter, FolderKanban, Globe, Lock, Pencil, Plus, Settings2, Trash2, X,
} from 'lucide-react';
import { Avatar, AvatarStack, Menu, ProgressBar } from '../../components/ui.jsx';
import { PRIORITY } from '../../lib/constants.js';
import { EMPTY_FILTERS, SORTS } from './boardOptions.js';

export default function BoardHeader({
  project, me, canEdit, canManage, filters, setFilters, sort, setSort, onNewColumn, onEditProject, onDeleteProject,
}) {
  const progress = project.task_count ? project.done_count / project.task_count : 0;
  const set = (k, v) => setFilters((f) => ({ ...f, [k]: f[k] === v ? EMPTY_FILTERS[k] : v }));
  const active = filters.priority || filters.person || filters.overdue || filters.text;
  const personName = filters.person === me.id ? 'Mis tareas' : project.members.find((m) => m.id === filters.person)?.name;

  return (
    <>
      <div className="board-bar">
        <nav className="crumbs" aria-label="Ruta">
          <Link to="/projects" className="crumb">Proyectos</Link>
          <ChevronRight size={14} />
          <span className="crumb is-current">{project.name}</span>
        </nav>
        <AvatarStack users={project.members} max={4} />
        <div className="board-progress" title={`${project.done_count} de ${project.task_count} tareas listas`}>
          <small>Avance {Math.round(progress * 100)}% · {project.done_count}/{project.task_count}</small>
          <ProgressBar value={progress} />
        </div>
      </div>

      <div className="board-head">
        <div className="board-title">
          <span className="project-icon" style={{ background: project.color }}><FolderKanban size={22} /></span>
          <div>
            <h1>
              {project.name}
              <span className={`pill ${project.is_public ? '' : 'pill-dark'}`}>
                {project.is_public ? <Globe size={11} /> : <Lock size={11} />} {project.is_public ? 'Público' : 'Privado'}
              </span>
              {!canEdit && <span className="pill pill-dark"><Lock size={11} /> Solo lectura</span>}
            </h1>
            <p className="muted">{project.description || 'Sin descripción'}</p>
          </div>
        </div>

        <div className="board-tools">
          <button
            className={`btn btn-soft ${filters.person === me.id ? 'is-on' : ''}`}
            onClick={() => set('person', me.id)}
            title="Ver solo las tareas asignadas a mí"
          >
            <Avatar user={me} size={18} /> Mis tareas
          </button>
          <input
            className="mini-search"
            placeholder="Filtrar tarjetas…"
            value={filters.text}
            onChange={(e) => setFilters((f) => ({ ...f, text: e.target.value }))}
          />
          <Menu
            trigger={<button className={`btn btn-soft ${filters.priority || filters.overdue || (filters.person && filters.person !== me.id) ? 'is-on' : ''}`}><Filter size={15} /> Filtro</button>}
            items={[
              { label: 'Solo vencidas', active: filters.overdue, icon: <span className="dot prio-dot-high" />, onClick: () => set('overdue', true) },
              ...Object.entries(PRIORITY).map(([k, p]) => ({
                label: p.label, active: filters.priority === k, icon: <span className={`dot prio-dot-${k}`} />, onClick: () => set('priority', k),
              })),
              ...project.members.filter((m) => m.id !== me.id).map((m) => ({
                label: m.name, active: filters.person === m.id, icon: <Avatar user={m} size={18} />, onClick: () => set('person', m.id),
              })),
            ]}
          />
          <Menu
            trigger={<button className="btn btn-soft"><ArrowUpDown size={15} /> {SORTS[sort]}</button>}
            items={Object.entries(SORTS).map(([k, label]) => ({
              label, active: sort === k, icon: sort === k ? <Check size={14} /> : <span style={{ width: 14 }} />, onClick: () => setSort(k),
            }))}
          />
          {canManage && (
            <Menu
              trigger={<button className="btn btn-soft" aria-label="Opciones del proyecto"><Settings2 size={15} /></button>}
              items={[
                { label: 'Editar proyecto', icon: <Pencil size={14} />, onClick: onEditProject },
                { label: 'Eliminar proyecto', icon: <Trash2 size={14} />, danger: true, onClick: onDeleteProject },
              ]}
            />
          )}
          {canEdit && <button className="btn btn-primary" onClick={onNewColumn}><Plus size={16} /> Columna</button>}
        </div>
      </div>

      {active && (
        <div className="filter-chips">
          {filters.person && <button className="chip" onClick={() => set('person', filters.person)}>{personName} <X size={12} /></button>}
          {filters.priority && <button className="chip" onClick={() => set('priority', filters.priority)}>{PRIORITY[filters.priority].label} <X size={12} /></button>}
          {filters.overdue && <button className="chip" onClick={() => set('overdue', true)}>Vencidas <X size={12} /></button>}
          {filters.text && <button className="chip" onClick={() => setFilters((f) => ({ ...f, text: '' }))}>“{filters.text}” <X size={12} /></button>}
          <button className="chip chip-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>Limpiar filtros</button>
        </div>
      )}
    </>
  );
}
