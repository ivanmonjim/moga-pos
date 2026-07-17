import { useQuery } from '@tanstack/react-query';
import { Card, ScrollX, Skeleton } from '@moga/ui';
import { api } from '../lib/api';

interface DashboardKpis {
  empresasActivas: number;
  empresasInactivas: number;
  empresasPrueba: number;
  empresasCanceladas: number;
  totalSucursales: number;
  totalUsuarios: number;
  cajasAbiertas: number;
  empresasRecientes: Array<{ id: string; nombreComercial: string; estado: string; createdAt: string }>;
}

function Kpi({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
  return (
    <Card>
      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--moga-text-dim)' }}>{label}</div>
      <div
        style={{
          fontSize: '1.9rem',
          fontWeight: 700,
          marginTop: '0.3rem',
          fontVariantNumeric: 'tabular-nums',
          color: accent ? 'transparent' : 'var(--moga-text)',
          backgroundImage: accent ? 'var(--moga-gradient)' : undefined,
          backgroundClip: accent ? 'text' : undefined,
          WebkitBackgroundClip: accent ? 'text' : undefined,
        }}
      >
        {value}
      </div>
    </Card>
  );
}

export function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['moga-dashboard'], queryFn: () => api.get<DashboardKpis>('/moga/dashboard') });

  if (isLoading || !data) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i}>
            <Skeleton width={80} height={12} />
            <div style={{ marginTop: 8 }}>
              <Skeleton width={50} height={28} />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
        <Kpi label="Empresas activas" value={data.empresasActivas} accent />
        <Kpi label="Empresas en prueba" value={data.empresasPrueba} />
        <Kpi label="Empresas inactivas" value={data.empresasInactivas} />
        <Kpi label="Empresas canceladas" value={data.empresasCanceladas} />
        <Kpi label="Sucursales totales" value={data.totalSucursales} />
        <Kpi label="Usuarios totales" value={data.totalUsuarios} />
        <Kpi label="Cajas abiertas ahora" value={data.cajasAbiertas} accent />
      </div>

      <Card>
        <h3 style={{ marginTop: 0 }}>Empresas recientes</h3>
        <ScrollX>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <tbody>
              {data.empresasRecientes.map((e) => (
                <tr key={e.id} style={{ borderTop: '1px solid var(--moga-border)' }}>
                  <td style={{ padding: '0.6rem 0' }}>{e.nombreComercial}</td>
                  <td style={{ color: 'var(--moga-text-dim)' }}>{e.estado}</td>
                  <td style={{ color: 'var(--moga-text-faint)', textAlign: 'right' }}>{new Date(e.createdAt).toLocaleDateString('es-MX')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollX>
      </Card>
    </div>
  );
}
