import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Select } from '@moga/ui';
import { api } from '../../lib/api';

type Periodo = 'HOY' | 'AYER' | 'SEMANA' | 'MES' | 'MES_ANTERIOR' | 'ANIO';

interface Resumen {
  totalVentas: number;
  numeroPedidos: number;
  ticketPromedio: number;
  variacionPct: number | null;
  porMetodo: Record<string, number>;
  porCajero: Record<string, number>;
  porHora: number[];
  productoMasVendido: { nombre: string; cantidad: number; monto: number } | null;
  topProductos: Array<{ nombre: string; cantidad: number; monto: number }>;
  categoriaMasVendida: string | null;
  descuentosTotal: number;
  cancelacionesTotal: number;
}

const PERIODOS: Array<{ value: Periodo; label: string }> = [
  { value: 'HOY', label: 'Hoy' },
  { value: 'AYER', label: 'Ayer' },
  { value: 'SEMANA', label: 'Esta semana' },
  { value: 'MES', label: 'Este mes' },
  { value: 'MES_ANTERIOR', label: 'Mes anterior' },
  { value: 'ANIO', label: 'Año actual' },
];

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card>
      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--moga-text-dim)' }}>{label}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.3rem', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      {sub && <div style={{ fontSize: '0.76rem', color: 'var(--moga-text-faint)', marginTop: '0.2rem' }}>{sub}</div>}
    </Card>
  );
}

export function AdminEstadisticasPage() {
  const [periodo, setPeriodo] = useState<Periodo>('HOY');
  const { data } = useQuery({
    queryKey: ['estadisticas', periodo],
    queryFn: () => api.get<Resumen>(`/app/estadisticas?periodo=${periodo}`),
  });

  const maxHora = data ? Math.max(1, ...data.porHora) : 1;

  return (
    <div style={{ maxWidth: 920 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <h1 style={{ fontSize: '1.3rem', margin: 0 }}>Estadísticas</h1>
        <Select value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)} style={{ maxWidth: 200 }}>
          {PERIODOS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </Select>
      </div>

      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.2rem' }}>
            <Kpi
              label="Ventas totales"
              value={`$${data.totalVentas.toFixed(2)}`}
              sub={data.variacionPct !== null ? `${data.variacionPct >= 0 ? '+' : ''}${data.variacionPct.toFixed(1)}% vs. periodo anterior` : undefined}
            />
            <Kpi label="Pedidos" value={String(data.numeroPedidos)} />
            <Kpi label="Ticket promedio" value={`$${data.ticketPromedio.toFixed(2)}`} />
            <Kpi label="Descuentos + cancelaciones" value={`$${(data.descuentosTotal + data.cancelacionesTotal).toFixed(2)}`} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.2rem' }}>
            <Card>
              <h3 style={{ marginTop: 0 }}>Productos más vendidos</h3>
              {data.topProductos.length === 0 && <div style={{ color: 'var(--moga-text-dim)' }}>Sin ventas en este periodo.</div>}
              {data.topProductos.map((p) => (
                <div key={p.nombre} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderTop: '1px solid var(--moga-border)', fontSize: '0.85rem' }}>
                  <span>{p.nombre}</span>
                  <span style={{ color: 'var(--moga-text-dim)' }}>{p.cantidad}× · ${p.monto.toFixed(2)}</span>
                </div>
              ))}
            </Card>

            <Card>
              <h3 style={{ marginTop: 0 }}>Ventas por cajero</h3>
              {Object.entries(data.porCajero).length === 0 && <div style={{ color: 'var(--moga-text-dim)' }}>Sin ventas en este periodo.</div>}
              {Object.entries(data.porCajero).map(([nombre, monto]) => (
                <div key={nombre} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderTop: '1px solid var(--moga-border)', fontSize: '0.85rem' }}>
                  <span>{nombre}</span>
                  <span style={{ color: 'var(--moga-text-dim)' }}>${monto.toFixed(2)}</span>
                </div>
              ))}
              <h3 style={{ marginTop: '1.2rem' }}>Ventas por método</h3>
              {Object.entries(data.porMetodo).map(([metodo, monto]) => (
                <div key={metodo} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderTop: '1px solid var(--moga-border)', fontSize: '0.85rem' }}>
                  <span>{metodo}</span>
                  <span style={{ color: 'var(--moga-text-dim)' }}>${monto.toFixed(2)}</span>
                </div>
              ))}
            </Card>
          </div>

          <Card>
            <h3 style={{ marginTop: 0 }}>Ventas por hora</h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: 80 }}>
              {data.porHora.map((v, h) => (
                <div key={h} title={`${h}:00 — $${v.toFixed(2)}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                  <div style={{ height: `${(v / maxHora) * 100}%`, minHeight: v > 0 ? 3 : 0, background: v > 0 ? 'var(--moga-gradient)' : 'var(--moga-surface-2)', borderRadius: 2 }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: 'var(--moga-text-faint)', marginTop: '0.4rem' }}>
              <span>0h</span>
              <span>6h</span>
              <span>12h</span>
              <span>18h</span>
              <span>23h</span>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
