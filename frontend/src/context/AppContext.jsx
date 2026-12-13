import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, tokenStore, AUTH_EXPIRED } from '../lib/api.js';
import { AppContext } from './appContext.js';

export function AppProvider({ children }) {
  const [me, setMe] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, kind = 'info') => {
    setToast({ message, kind, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  const clearSession = useCallback(() => {
    tokenStore.set(null);
    setMe(null);
    setUsers([]);
    setProjects([]);
    setActivity([]);
    setLoaded(false);
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) { setAuthChecked(true); return; }
    api.get('/auth/me')
      .then(setMe)
      .catch((e) => { if (e.status === 401) clearSession(); else setError(e.message); })
      .finally(() => setAuthChecked(true));
  }, [clearSession]);

  useEffect(() => {
    const onExpired = () => { clearSession(); notify('Tu sesión expiró. Volvé a ingresar.', 'error'); };
    window.addEventListener(AUTH_EXPIRED, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED, onExpired);
  }, [clearSession, notify]);

  const refresh = useCallback(async () => {
    try {
      const [u, p, a] = await Promise.all([api.get('/users'), api.get('/projects'), api.get('/activity?limit=8')]);
      setUsers(u);
      setProjects(p);
      setActivity(a);
      setError(null);
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    } finally {
      setLoaded(true);
    }
  }, []);

  const meId = me?.id;
  useEffect(() => { if (meId) refresh(); }, [meId, refresh]);

  const login = useCallback(async (username, password) => {
    const { token, user } = await api.post('/auth/login', { username, password });
    tokenStore.set(token);
    setError(null);
    setMe(user);
  }, []);

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    clearSession();
  }, [clearSession]);

  const value = useMemo(() => {
    const currentUser = me ? { ...me, ...(users.find((u) => u.id === me.id) ?? {}) } : null;
    return {
      me, setMe, currentUser, authChecked, login, logout,
      users, projects, activity, error, loaded, toast, notify, refresh,
    };
  }, [me, authChecked, login, logout, users, projects, activity, error, loaded, toast, notify, refresh]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

