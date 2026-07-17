import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card } from '@moga/ui';
import { api } from '../lib/api';

interface DetalleComanda {
  id: string;
  cantidad: number;
  producto: { nombre: string; tiempoPrepMin: number | null };
  observaciones: Array<{ texto: string }>;
}

interface ComandaCocina {
  id: string;
  numero: number;
  estado: 'ENVIADA_COCINA' | 'EN_PREPARACION' | 'LISTA';
  tipoPedido: string;
  mesa: { nombre: string } | null;
  createdAt: string;
  detalles: DetalleComanda[];
}

const SIGUIENTE: Record<ComandaCocina['estado'], { estado: string; label: string } | null> = {
  ENVIADA_COCINA: { estado: 'EN_PREPARACION', label: 'Comenzar a preparar' },
  EN_PREPARACION: { estado: 'LISTA', label: 'Marcar lista' },
  LISTA: { estado: 'ENTREGADA', label: 'Marcar entregada' },
};

const COLUMNA: Record<ComandaCocina['estado'], string> = {
  ENVIADA_COCINA: 'Nuevas',
  EN_PREPARACION: 'En preparación',
  LISTA: 'Listas',
};

function minutosDesde(fecha: string) {
  return Math.floor((Date.now() - new Date(fecha).getTime()) / 60000);
}

export function CocinaPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['cocina-comandas'],
    queryFn: () => api.get<ComandaCocina[]>('/app/cocina/comandas'),
    refetchInterval: 4000,
  });

  async function avanzar(comanda: ComandaCocina) {
    const siguiente = SIGUIENTE[comanda.estado];
    if (!siguiente) return;
    await api.patch(`/app/cocina/comandas/${comanda.id}/estado`, { estado: siguiente.estado });
    await queryClient.invalidateQueries({ queryKey: ['cocina-comandas'] });
  }

  const columnas: ComandaCocina['estado'][] = ['ENVIADA_COCINA', 'EN_PREPARACION', 'LISTA'];

  return (
    <div style={{ flex: 1, padding: '1.4rem', overflow: 'auto' }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0, marginBottom: '1.2rem' }}>Cocina</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(240px, 1fr))', gap: '1rem', alignItems: 'start' }}>
        {columnas.map((estado) => {
          const comandas = (data ?? []).filter((c) => c.estado === estado);
          return (
            <div key={estado}>
              <h3 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--moga-text-dim)' }}>
                {COLUMNA[estado]} · {comandas.length}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {comandas.map((c) => {
                  const espera = minutosDesde(c.createdAt);
                  const siguiente = SIGUIENTE[c.estado];
                  return (
                    <Card key={c.id} style={{ borderColor: espera > 15 ? 'var(--moga-bad)' : undefined }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <div style={{ fontWeight: 700 }}>#{String(c.numero).padStart(4, '0')}</div>
                        <div style={{ fontSize: '0.75rem', color: espera > 15 ? 'var(--moga-bad)' : 'var(--moga-text-faint)' }}>{espera} min</div>
                      </div>
                      <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.78rem', marginBottom: '0.6rem' }}>
                        {c.mesa?.nombre ?? c.tipoPedido}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        {c.detalles.map((d) => (
                          <div key={d.id} style={{ fontSize: '0.85rem' }}>
                            <div>
                              {d.cantidad}× {d.producto.nombre}
                            </div>
                            {d.observaciones.map((o, i) => (
                              <div key={i} style={{ color: 'var(--moga-warn)', fontSize: '0.76rem', fontStyle: 'italic' }}>
                                {o.texto}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                      {siguiente && (
                        <Button style={{ marginTop: '0.8rem', width: '100%' }} onClick={() => avanzar(c)}>
                          {siguiente.label}
                        </Button>
                      )}
                    </Card>
                  );
                })}
                {comandas.length === 0 && <div style={{ color: 'var(--moga-text-faint)', fontSize: '0.82rem' }}>Sin pedidos.</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
