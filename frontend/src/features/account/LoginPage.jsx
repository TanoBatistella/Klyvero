import { useEffect, useState } from 'react';
import { Eye, EyeOff, LogIn, Sparkles } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApp } from '../../context/appContext.js';
import { LogoMark } from '../../components/Logo.jsx';

const DEMO_USER = 'tiziano';
const DEMO_PASSWORD = 'klyvero123';

export default function Login() {
  const { login } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    api.get('/health').then((h) => setDemo(Boolean(h?.demo))).catch(() => {});
  }, []);

  async function enter(user, pass) {
    setBusy(true);
    setError('');
    try {
      await login(user, pass);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function enterDemo() {
    setUsername(DEMO_USER);
    setPassword(DEMO_PASSWORD);
    enter(DEMO_USER, DEMO_PASSWORD);
  }

  function submit(e) {
    e.preventDefault();
    if (!username.trim() || !password) return setError('Completá usuario y contraseña');
    enter(username.trim(), password);
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="login-brand">
          <LogoMark size={48} />
          <div>
            <h1>Klyvero</h1>
            <p className="muted">Gestión de tareas para equipos</p>
          </div>
        </div>

        <h2>Iniciar sesión</h2>

        {demo && (
          <button type="button" className="demo-hint" onClick={enterDemo} disabled={busy}>
            <Sparkles size={16} />
            <span>
              <strong>Probá la demo</strong>
              <small>Entrás con un clic a tu propia copia: lo que cambies solo lo ves vos</small>
            </span>
          </button>
        )}

        <label className="field">
          <span>Usuario o email</span>
          <input
            autoFocus
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="ej: tiziano"
          />
        </label>

        <label className="field">
          <span>Contraseña</span>
          <div className="password-input">
            <input
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="icon-btn sm" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {error && <div className="form-error" role="alert">{error}</div>}

        <button className="btn btn-primary btn-block" disabled={busy}>
          <LogIn size={16} /> {busy ? 'Ingresando…' : 'Ingresar'}
        </button>

        <p className="muted small center-text">¿No tenés cuenta? Pedile acceso a un administrador del equipo.</p>
      </form>
    </div>
  );
}
