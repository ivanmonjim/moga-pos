import { useQuery } from '@tanstack/react-query';
import { Card } from '@moga/ui';
import { api } from '../lib/api';

interface Mesa {
  id: string;
  nombre: string;
  capacidad: number | null;
  estado: 'LIBRE' | 'OCUPADA' | 'RESERVADA';
}

const TONE: Record<Mesa['estado'], 'good' | 'bad' | 'warn'> = { LIBRE: 'good', OCUPADA: 'bad', RESERVADA: 'warn' };

export function MesasPage() {
  const { data } = useQuery({ queryKey: ['mesas'], queryFn: () => api.get<Mesa[]>('/app/mesas') });

  return (
    <div style={{ padding: '1.5rem', flex: 1 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Mesas</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '1rem' }}>
        {data?.map((m) => (
          <Card key={m.id} style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700 }}>{m.nombre}</div>
            <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.8rem', margin: '0.3rem 0' }}>{m.capacidad ?? '—'} personas</div>
            <span className={`moga-badge moga-badge-${TONE[m.estado]}`}>{m.estado}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
