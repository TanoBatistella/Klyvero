import { useState } from 'react';
import { KeyRound, LogOut, Save } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { Avatar } from '../../components/ui.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { PALETTE } from '../../lib/constants.js';

export default function Settings() {
  const { me, setMe, notify, refresh, logout } = useApp();
  const [profile, setProfile] = useState({ name: me.name, username: me.username, email: me.email, role: me.role, color: me.color });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(null);
  const set = (k, v) => setProfile((p) => ({ ...p, [k]: v }));

  const dirty = Object.keys(profile).some((k) => profile[k] !== me[k]);

  async function saveProfile(e) {
    e.preventDefault();
    setBusy('profile');
    try {
      const updated = await api.patch(`/users/${me.id}`, profile);
      setMe(updated);
      refresh();
      notify('Perfil actualizado');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pw.next.length < 6) return notify('La nueva contraseña debe tener al menos 6 caracteres', 'error');
    if (pw.next !== pw.confirm) return notify('Las contraseñas no coinciden', 'error');
    setBusy('pw');
    try {
      await api.post('/auth/password', { current: pw.current, next: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      notify('Contraseña actualizada. Se cerraron tus otras sesiones.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="page narrow">
      <header className="page-head">
        <div>
          <h1>Ajustes</h1>
          <p className="muted">Tu perfil y seguridad de la cuenta</p>
        </div>
        <button className="btn btn-soft" onClick={logout}><LogOut size={15} /> Cerrar sesión</button>
      </header>

      <section className="panel">
        <div className="panel-head"><h3>Mi perfil</h3>{me.is_admin && <span className="pill">Administrador</span>}</div>
        <form className="profile-form" onSubmit={saveProfile}>
          <Avatar user={{ name: profile.name || '?', color: profile.color }} size={72} />
          <div className="form-grid">
            <label className="field"><span>Nombre</span><input value={profile.name} maxLength={120} onChange={(e) => set('name', e.target.value)} /></label>
            <label className="field"><span>Usuario</span><input value={profile.username} maxLength={40} autoComplete="username" onChange={(e) => set('username', e.target.value.toLowerCase())} /></label>
            <label className="field"><span>Email</span><input type="email" value={profile.email} onChange={(e) => set('email', e.target.value)} /></label>
            <label className="field"><span>Rol</span><input value={profile.role} maxLength={80} onChange={(e) => set('role', e.target.value)} /></label>
            <div className="field span-2">
              <span>Color</span>
              <div className="swatches">
                {PALETTE.map((c) => (
                  <button type="button" key={c} className={`swatch ${profile.color === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => set('color', c)} aria-label={c} />
                ))}
              </div>
            </div>
            <div className="span-2">
              <button className="btn btn-primary" disabled={!dirty || busy === 'profile'}><Save size={15} /> Guardar perfil</button>
            </div>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-head"><h3>Cambiar contraseña</h3></div>
        <form className="form-grid" onSubmit={changePassword}>
          <label className="field span-2">
            <span>Contraseña actual</span>
            <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          </label>
          <label className="field">
            <span>Nueva contraseña</span>
            <input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </label>
          <label className="field">
            <span>Repetir nueva contraseña</span>
            <input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </label>
          {pw.confirm && pw.next !== pw.confirm && <p className="form-error span-2">Las contraseñas no coinciden</p>}
          <div className="span-2">
            <button className="btn btn-primary" disabled={!pw.current || !pw.next || busy === 'pw'}><KeyRound size={15} /> Actualizar contraseña</button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="about">
          <LogoMark size={48} />
          <div>
            <strong>Klyvero 1.1</strong>
            <p className="muted small">Gestor de tareas para equipos · React + Express + PostgreSQL</p>
          </div>
        </div>
      </section>
    </div>
  );
}
