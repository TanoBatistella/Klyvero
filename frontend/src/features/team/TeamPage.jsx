import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { useConfirm } from '../../context/confirmContext.js';
import { Avatar, Menu, Modal, ProgressBar } from '../../components/ui.jsx';
import { PALETTE } from '../../lib/constants.js';

export default function Team() {
  const { users, notify, refresh, currentUser } = useApp();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null);
  const isAdmin = currentUser?.is_admin;
  const maxOpen = Math.max(1, ...users.map((u) => u.open_tasks));

  async function remove(u) {
    const ok = await confirm({ title: 'Eliminar miembro', message: `${u.name} va a dejar de tener acceso y se lo va a quitar de sus tareas y proyectos.` });
    if (!ok) return;
    try {
      await api.del(`/users/${u.id}`);
      notify('Miembro eliminado');
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Equipo</h1>
          <p className="muted">{users.length} personas · carga de trabajo actual</p>
        </div>
        {isAdmin && <button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={16} /> Agregar miembro</button>}
      </header>

      <div className="team-grid">
        {users.map((u) => {
          const items = isAdmin
            ? [
              { label: 'Editar', icon: <Pencil size={14} />, onClick: () => setEditing(u) },
              u.id !== currentUser.id && { label: 'Eliminar', icon: <Trash2 size={14} />, danger: true, onClick: () => remove(u) },
            ]
            : u.id === currentUser?.id ? [{ label: 'Editar mi perfil', icon: <Pencil size={14} />, onClick: () => navigate('/settings') }] : [];
          return (
            <div key={u.id} className="member-card">
              <div className="member-top">
                <Avatar user={u} size={52} />
                {items.filter(Boolean).length > 0 && (
                  <Menu trigger={<button className="icon-btn" aria-label="Opciones"><MoreHorizontal size={16} /></button>} items={items} />
                )}
              </div>
              <h3>
                {u.name}
                {u.id === currentUser?.id && <span className="muted small"> (vos)</span>}
              </h3>
              <p className="muted">@{u.username} · {u.role}</p>
              <p className="muted small"><Mail size={12} /> {u.email}</p>
              {u.is_admin && <p className="small admin-tag"><ShieldCheck size={12} /> Administrador</p>}
              <div className="member-load">
                <div className="project-card-progress">
                  <small>{u.open_tasks} abiertas</small>
                  <small>{u.done_tasks} completadas</small>
                </div>
                <ProgressBar value={u.open_tasks / maxOpen} height={6} />
              </div>
            </div>
          );
        })}
      </div>

      {editing && <MemberModal user={editing.id ? editing : null} onClose={() => setEditing(null)} />}
    </div>
  );
}

function MemberModal({ user, onClose }) {
  const { notify, refresh, currentUser, me, setMe } = useApp();
  const [form, setForm] = useState({
    name: user?.name ?? '', username: user?.username ?? '', email: user?.email ?? '',
    role: user?.role ?? '', color: user?.color ?? PALETTE[2], is_admin: user?.is_admin ?? false, password: '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const isSelf = user?.id === currentUser.id;

  async function save(e) {
    e?.preventDefault();
    if (!user && form.password.length < 6) return notify('La contraseña debe tener al menos 6 caracteres', 'error');
    setBusy(true);
    try {
      const payload = { ...form };
      if (user && !payload.password) delete payload.password;
      if (isSelf) { delete payload.password; delete payload.is_admin; }
      const saved = user ? await api.patch(`/users/${user.id}`, payload) : await api.post('/users', payload);
      if (saved.id === me.id) setMe(saved);
      notify(user ? 'Miembro actualizado' : `Usuario "${saved.username}" creado`);
      refresh();
      onClose();
    } catch (err) {
      notify(err.message, 'error');
      setBusy(false);
    }
  }

  return (
    <Modal
      title={user ? `Editar a ${user.name}` : 'Nuevo miembro'}
      onClose={onClose}
      width={520}
      footer={<><span className="grow" /><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" onClick={save} disabled={busy}>Guardar</button></>}
    >
      <form className="form-grid" onSubmit={save}>
        <div className="span-2 row center">
          <Avatar user={{ name: form.name || '?', color: form.color }} size={56} />
        </div>
        <label className="field span-2"><span>Nombre</span><input autoFocus maxLength={120} value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
        <label className="field"><span>Usuario</span><input maxLength={40} value={form.username} autoComplete="off" onChange={(e) => set('username', e.target.value.toLowerCase())} placeholder="ej: jperez" /></label>
        <label className="field"><span>Email</span><input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></label>
        <label className="field"><span>Rol</span><input maxLength={80} value={form.role} onChange={(e) => set('role', e.target.value)} placeholder="Ej: Diseñador" /></label>
        {!isSelf && (
          <label className="field">
            <span>{user ? 'Nueva contraseña (opcional)' : 'Contraseña'}</span>
            <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder={user ? 'Dejar vacío para no cambiarla' : 'Mínimo 6 caracteres'} />
          </label>
        )}
        <div className="field span-2">
          <span>Color</span>
          <div className="swatches">
            {PALETTE.map((c) => (
              <button type="button" key={c} className={`swatch ${form.color === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => set('color', c)} aria-label={c} />
            ))}
          </div>
        </div>
        {!isSelf && (
          <label className="check span-2">
            <input type="checkbox" checked={form.is_admin} onChange={(e) => set('is_admin', e.target.checked)} />
            Administrador (gestiona el equipo y todos los proyectos)
          </label>
        )}
        <button hidden />
      </form>
    </Modal>
  );
}
