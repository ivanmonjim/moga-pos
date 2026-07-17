import { useQuery } from '@tanstack/react-query';
import { Card, ScrollX } from '@moga/ui';
import { api } from '../../lib/api';

interface Venta {
  id: string;
  total: string;
  createdAt: string;
  metodoPago: { clave: string };
  usuario: { nombre: string };
  comanda: { numero: number; tipoPedido: string };
}

export function AdminVentasPage() {
  const { data } = useQuery({ queryKey: ['admin-ventas'], queryFn: () => api.get<Venta[]>('/app/ventas') });

  return (
    <div style={{ maxWidth: 900 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Historial de ventas — hoy</h1>
      <Card style={{ padding: 0 }}>
       <ScrollX>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--moga-text-dim)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '0.7rem 1.1rem' }}>Hora</th>
              <th>Comanda</th>
              <th>Tipo</th>
              <th>Método</th>
              <th>Cajero</th>
              <th style={{ textAlign: 'right', paddingRight: '1.1rem' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((v) => (
              <tr key={v.id} style={{ borderTop: '1px solid var(--moga-border)' }}>
                <td style={{ padding: '0.6rem 1.1rem', color: 'var(--moga-text-faint)' }}>{new Date(v.createdAt).toLocaleTimeString('es-MX')}</td>
                <td>#{String(v.comanda.numero).padStart(4, '0')}</td>
                <td style={{ color: 'var(--moga-text-dim)' }}>{v.comanda.tipoPedido}</td>
                <td style={{ color: 'var(--moga-text-dim)' }}>{v.metodoPago.clave}</td>
                <td style={{ color: 'var(--moga-text-dim)' }}>{v.usuario.nombre}</td>
                <td style={{ textAlign: 'right', paddingRight: '1.1rem', fontVariantNumeric: 'tabular-nums' }}>${v.total}</td>
              </tr>
            ))}
            {data?.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: '1.2rem', color: 'var(--moga-text-dim)' }}>
                  Sin ventas registradas hoy.
                </td>
              </tr>
            )}
          </tbody>
        </table>
       </ScrollX>
      </Card>
    </div>
  );
}
