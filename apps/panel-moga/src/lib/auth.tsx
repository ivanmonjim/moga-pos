import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, ApiError } from './api';

interface UsuarioMoga {
  id: string;
  nombre: string;
  email: string;
  rol: 'SUPERADMIN_MOGA' | 'SOPORTE_MOGA';
}

interface SessionState {
  usuario: UsuarioMoga | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioMoga | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .post<{ usuario: UsuarioMoga }>('/moga/auth/me')
      .then((r) => setUsuario(r.usuario))
      .catch(() => setUsuario(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const r = await api.post<{ usuario: UsuarioMoga }>('/moga/auth/login', { email, password });
    setUsuario(r.usuario);
  }

  async function logout() {
    await api.post('/auth/logout').catch(() => {});
    setUsuario(null);
  }

  return <SessionContext.Provider value={{ usuario, loading, login, logout }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider');
  return ctx;
}

export { ApiError };
