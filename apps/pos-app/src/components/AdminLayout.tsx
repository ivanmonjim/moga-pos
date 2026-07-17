import { NavLink, Outlet } from 'react-router-dom';

const ADMIN_NAV = [
  { to: '/admin', label: 'Resumen', end: true },
  { to: '/admin/estadisticas', label: 'Estadísticas' },
  { to: '/admin/categorias', label: 'Categorías' },
  { to: '/admin/productos', label: 'Productos' },
  { to: '/admin/mesas', label: 'Mesas' },
  { to: '/admin/usuarios', label: 'Usuarios' },
  { to: '/admin/cajas', label: 'Cajas' },
  { to: '/admin/ventas', label: 'Historial de ventas' },
  { to: '/admin/cajas-historial', label: 'Historial de cajas' },
];

export function AdminLayout() {
  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
      <nav
        style={{
          width: 200,
          flexShrink: 0,
          borderRight: '1px solid var(--moga-border)',
          padding: '1.2rem 0.8rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.15rem',
        }}
      >
        {ADMIN_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            style={({ isActive }) => ({
              padding: '0.55rem 0.7rem',
              borderRadius: 8,
              fontSize: '0.85rem',
              textDecoration: 'none',
              color: isActive ? 'var(--moga-text)' : 'var(--moga-text-dim)',
              background: isActive ? 'var(--moga-surface-2)' : 'transparent',
              fontWeight: isActive ? 600 : 400,
            })}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div style={{ flex: 1, overflow: 'auto', padding: '1.5rem' }}>
        <Outlet />
      </div>
    </div>
  );
}
