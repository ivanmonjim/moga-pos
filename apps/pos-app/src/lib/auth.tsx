import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, ApiError } from './api';

export interface UsuarioEmpresaSesion {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  permisos: string[];
  empresa: { id: string; nombre: string; estado?: string };
  sucursal: { id: string; nombre: string } | null;
}

interface SessionState {
  usuario: UsuarioEmpresaSesion | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permiso: string) => boolean;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioEmpresaSesion | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .post<{ usuario: UsuarioEmpresaSesion }>('/app/auth/me')
      .then((r) => setUsuario(r.usuario))
      .catch(() => setUsuario(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const r = await api.post<{ usuario: UsuarioEmpresaSesion }>('/app/auth/login', { email, password });
    setUsuario(r.usuario);
  }

  async function logout() {
    await api.post('/auth/logout').catch(() => {});
    sessionStorage.removeItem('moga_admin_verified');
    setUsuario(null);
  }

  function hasPermission(permiso: string) {
    return usuario?.permisos.includes(permiso) ?? false;
  }

  return (
    <SessionContext.Provider value={{ usuario, loading, login, logout, hasPermission }}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider');
  return ctx;
}

export { ApiError };
