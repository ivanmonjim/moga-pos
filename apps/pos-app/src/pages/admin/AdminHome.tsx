import { useQuery } from '@tanstack/react-query';
import { Card } from '@moga/ui';
import { api } from '../../lib/api';

interface Resumen {
  totalVentas: number;
  numeroPedidos: number;
  ticketPromedio: number;
}

export function AdminHomePage() {
  const { data } = useQuery({ queryKey: ['estadisticas-hoy'], queryFn: () => api.get<Resumen>('/app/estadisticas') });

  return (
    <div>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Resumen de hoy</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', maxWidth: 700 }}>
        <Card>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>Ventas de hoy</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '0.3rem' }}>${(data?.totalVentas ?? 0).toFixed(2)}</div>
        </Card>
        <Card>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>Pedidos</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '0.3rem' }}>{data?.numeroPedidos ?? 0}</div>
        </Card>
        <Card>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>Ticket promedio</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '0.3rem' }}>${(data?.ticketPromedio ?? 0).toFixed(2)}</div>
        </Card>
      </div>
      <p style={{ color: 'var(--moga-text-dim)', marginTop: '1.6rem', maxWidth: 560 }}>
        Usa el menú de la izquierda para administrar categorías, productos, mesas, usuarios, cajas y consultar el historial de ventas y de
        cajas de tu negocio.
      </p>
    </div>
  );
}
