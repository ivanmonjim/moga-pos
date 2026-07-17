import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Input, Logo } from '@moga/ui';
import { api, ApiError } from '../lib/api';
import { useSession } from '../lib/auth';

interface TurnoActual {
  id: string;
  estado: 'ABIERTO';
}

export function HomePage() {
  const { usuario, logout } = useSession();
  const navigate = useNavigate();
  const { data: turno, isLoading } = useQuery({
    queryKey: ['turno-actual'],
    queryFn: () => api.get<TurnoActual | null>('/app/caja/turnos/actual'),
  });

  const [showAdminAuth, setShowAdminAuth] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function verificarAdmin() {
    setError(null);
    try {
      const res = await api.post<{ ok: boolean }>('/app/auth/verificar-admin', { password });
      if (res.ok) {
        sessionStorage.setItem('moga_admin_verified', '1');
        navigate('/admin');
      } else {
        setError('Contraseña incorrecta.');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo verificar.');
    }
  }

  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '2.4rem',
        background: 'radial-gradient(1200px 600px at 50% -10%, rgba(109,107,246,0.14), transparent), var(--moga-bg)',
      }}
    >
      <Logo height={32} />

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 600 }}>{usuario?.empresa.nombre}</div>
        <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.85rem' }}>
          {usuario?.sucursal?.nombre} · {usuario?.nombre}
        </div>
      </div>

      {!showAdminAuth ? (
        <div style={{ display: 'flex', gap: '1.4rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {usuario?.permisos.includes('caja.abrir') && (
            <Card
              style={{ width: 220, padding: '2rem 1.4rem', textAlign: 'center', cursor: 'pointer' }}
              onClick={() => navigate(turno ? '/pos' : '/caja/abrir')}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.6rem' }}>🧾</div>
              <div style={{ fontWeight: 700 }}>{turno ? 'Continuar venta' : 'Abrir caja'}</div>
              <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.8rem', marginTop: '0.3rem' }}>
                {isLoading ? 'Verificando turno…' : turno ? 'Ya tienes un turno abierto' : 'Inicia tu turno de venta'}
              </div>
            </Card>
          )}

          {!usuario?.permisos.includes('caja.abrir') && usuario?.permisos.includes('comanda.crear') && (
            <Card style={{ width: 220, padding: '2rem 1.4rem', textAlign: 'center', cursor: 'pointer' }} onClick={() => navigate('/pos')}>
              <div style={{ fontSize: '2rem', marginBottom: '0.6rem' }}>📋</div>
              <div style={{ fontWeight: 700 }}>Tomar pedidos</div>
              <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.8rem', marginTop: '0.3rem' }}>Crear y gestionar comandas</div>
            </Card>
          )}

          {usuario?.permisos.includes('cocina.cambiar_estado') && (
            <Card style={{ width: 220, padding: '2rem 1.4rem', textAlign: 'center', cursor: 'pointer' }} onClick={() => navigate('/cocina')}>
              <div style={{ fontSize: '2rem', marginBottom: '0.6rem' }}>🍳</div>
              <div style={{ fontWeight: 700 }}>Cocina</div>
              <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.8rem', marginTop: '0.3rem' }}>Ver pedidos pendientes</div>
            </Card>
          )}

          {usuario?.permisos.includes('administracion.acceder') && (
            <Card style={{ width: 220, padding: '2rem 1.4rem', textAlign: 'center', cursor: 'pointer' }} onClick={() => setShowAdminAuth(true)}>
              <div style={{ fontSize: '2rem', marginBottom: '0.6rem' }}>⚙️</div>
              <div style={{ fontWeight: 700 }}>Administración</div>
              <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.8rem', marginTop: '0.3rem' }}>Requiere contraseña o PIN</div>
            </Card>
          )}
        </div>
      ) : (
        <Card style={{ width: 320, padding: '1.6rem' }}>
          <Field label="Contraseña administrativa">
            <Input type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && verificarAdmin()} />
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', fontSize: '0.82rem', marginTop: '0.4rem' }}>{error}</div>}
          <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem' }}>
            <Button variant="secondary" onClick={() => setShowAdminAuth(false)} style={{ flex: 1 }}>
              Cancelar
            </Button>
            <Button onClick={verificarAdmin} style={{ flex: 1 }}>
              Entrar
            </Button>
          </div>
        </Card>
      )}

      <Button variant="ghost" onClick={() => logout()}>
        Cerrar sesión
      </Button>
    </div>
  );
}
