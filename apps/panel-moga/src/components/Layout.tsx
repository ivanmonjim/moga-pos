import { NavLink, Outlet } from 'react-router-dom';
import { Logo } from '@moga/ui';
import { useSession } from '../lib/auth';

const NAV = [
  { to: '/', label: '◆', title: 'Dashboard' },
  { to: '/empresas', label: '▤', title: 'Empresas' },
  { to: '/planes', label: '%', title: 'Planes' },
  { to: '/auditoria', label: '☰', title: 'Auditoría' },
];

export function Layout() {
  const { usuario, logout } = useSession();

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <aside className="moga-sidebar">
        <div style={{ marginBottom: '1rem' }}>
          <Logo height={22} />
        </div>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `moga-sidebar-item${isActive ? ' active' : ''}`}
            title={item.title}
          >
            {item.label}
          </NavLink>
        ))}
        <div style={{ marginTop: 'auto' }}>
          <button className="moga-sidebar-item" title="Cerrar sesión" onClick={() => logout()} style={{ border: 'none', cursor: 'pointer' }}>
            ⏻
          </button>
        </div>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header
          style={{
            height: 60,
            borderBottom: '1px solid var(--moga-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 1.5rem',
            flexShrink: 0,
          }}
        >
          <div style={{ fontWeight: 700 }}>Panel MOGA</div>
          <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.85rem' }}>
            {usuario?.nombre} · <span style={{ color: 'var(--moga-text-faint)' }}>{usuario?.rol}</span>
          </div>
        </header>
        <main style={{ flex: 1, overflow: 'auto', padding: '2rem' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
