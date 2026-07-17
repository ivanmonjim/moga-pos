import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card } from '@moga/ui';
import { api } from '../lib/api';

interface ResumenSoporte {
  empresa: { id: string; nombreComercial: string; estado: string; plan: string | null };
  totalSucursales: number;
  totalUsuarios: number;
  cajasAbiertas: number;
  ventasHoy: number;
  pedidosHoy: number;
  auditoriaReciente: Array<{ id: string; accion: string; entidad: string; createdAt: string; motivo: string | null }>;
}

interface SesionActiva {
  id: string;
  motivo: string;
  iniciadaEn: string;
}

export function SoportePage() {
  const { empresaId } = useParams<{ empresaId: string }>();
  const navigate = useNavigate();

  const { data: sesion } = useQuery({
    queryKey: ['soporte-activa', empresaId],
    queryFn: () => api.get<SesionActiva | null>(`/moga/soporte/${empresaId}/activa`),
    enabled: !!empresaId,
  });

  const { data } = useQuery({
    queryKey: ['soporte-resumen', empresaId],
    queryFn: () => api.get<ResumenSoporte>(`/moga/soporte/${empresaId}/resumen`),
    enabled: !!empresaId,
  });

  async function finalizar() {
    if (sesion) await api.post(`/moga/soporte/sesiones/${sesion.id}/finalizar`);
    navigate(`/empresas/${empresaId}`);
  }

  if (!data) return <div>Cargando…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', maxWidth: 780 }}>
      <div
        style={{
          background: 'var(--moga-warn-bg)',
          border: '1px solid var(--moga-warn)',
          borderRadius: 10,
          padding: '0.9rem 1.2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, color: 'var(--moga-warn)' }}>MODO SOPORTE ACTIVO</div>
          {sesion && <div style={{ fontSize: '0.82rem', color: 'var(--moga-text-dim)' }}>Motivo: {sesion.motivo}</div>}
        </div>
        <Button variant="secondary" onClick={finalizar}>
          Finalizar sesión
        </Button>
      </div>

      <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{data.empresa.nombreComercial}</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
        <Card>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>Ventas de hoy</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>${data.ventasHoy.toFixed(2)}</div>
        </Card>
        <Card>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>Pedidos hoy</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{data.pedidosHoy}</div>
        </Card>
        <Card>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>Cajas abiertas</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{data.cajasAbiertas}</div>
        </Card>
        <Card>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>Usuarios</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{data.totalUsuarios}</div>
        </Card>
      </div>

      <Card>
        <h3 style={{ marginTop: 0 }}>Auditoría reciente de esta empresa</h3>
        {data.auditoriaReciente.map((a) => (
          <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderTop: '1px solid var(--moga-border)', fontSize: '0.85rem' }}>
            <span className="mono" style={{ fontFamily: 'var(--moga-font-mono)' }}>{a.accion}</span>
            <span style={{ color: 'var(--moga-text-faint)' }}>{new Date(a.createdAt).toLocaleString('es-MX')}</span>
          </div>
        ))}
        {data.auditoriaReciente.length === 0 && <div style={{ color: 'var(--moga-text-dim)' }}>Sin actividad reciente.</div>}
      </Card>
    </div>
  );
}
