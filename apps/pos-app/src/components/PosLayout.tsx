import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Logo } from '@moga/ui';
import { useSession } from '../lib/auth';
import { api } from '../lib/api';

const NAV = [
  { to: '/', label: '⌂', title: 'Inicio', end: true, permiso: null as string | null },
  { to: '/pos', label: '🧾', title: 'Punto de venta', end: false, permiso: 'comanda.crear' },
  { to: '/mesas', label: '▦', title: 'Mesas', end: false, permiso: 'comanda.crear' },
  { to: '/cocina', label: '🍳', title: 'Cocina', end: false, permiso: 'cocina.cambiar_estado' },
  { to: '/admin', label: '⚙', title: 'Administración', end: false, permiso: 'administracion.acceder' },
];

export function PosLayout() {
  const { usuario, logout } = useSession();
  const navigate = useNavigate();
  const { data: turno } = useQuery({ queryKey: ['turno-actual'], queryFn: () => api.get<{ id: string } | null>('/app/caja/turnos/actual') });

  const nav = NAV.filter((item) => !item.permiso || usuario?.permisos.includes(item.permiso));

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <aside className="moga-sidebar">
        <div style={{ marginBottom: '0.6rem' }}>
          <Logo height={20} />
        </div>
        {nav.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `moga-sidebar-item${isActive ? ' active' : ''}`} title={item.title}>
            {item.label}
          </NavLink>
        ))}
        <div style={{ marginTop: 'auto' }}>
          <button className="moga-sidebar-item" title="Cerrar sesión" onClick={() => logout()} style={{ border: 'none', cursor: 'pointer', background: 'none' }}>
            ⏻
          </button>
        </div>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header
          style={{
            height: 56,
            borderBottom: '1px solid var(--moga-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 1.4rem',
            flexShrink: 0,
            fontSize: '0.85rem',
          }}
        >
          <div>
            <b>{usuario?.empresa.nombre}</b> <span style={{ color: 'var(--moga-text-dim)' }}>· {usuario?.sucursal?.nombre}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span
              className={`moga-badge ${turno ? 'moga-badge-good' : 'moga-badge-neutral'}`}
              style={{ cursor: turno ? 'pointer' : 'default' }}
              onClick={() => turno && navigate('/caja/cerrar')}
              title={turno ? 'Cerrar caja' : undefined}
            >
              {turno ? 'Caja abierta' : 'Sin turno'}
            </span>
            <span style={{ color: 'var(--moga-text-dim)' }}>{usuario?.nombre}</span>
          </div>
        </header>
        <main style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
