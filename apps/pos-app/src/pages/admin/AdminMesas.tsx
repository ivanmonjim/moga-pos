import { FormEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Field, Input } from '@moga/ui';
import { api, ApiError } from '../../lib/api';

interface Mesa {
  id: string;
  nombre: string;
  capacidad: number | null;
  estado: 'LIBRE' | 'OCUPADA' | 'RESERVADA';
}

const TONE: Record<Mesa['estado'], 'good' | 'bad' | 'warn'> = { LIBRE: 'good', OCUPADA: 'bad', RESERVADA: 'warn' };

export function AdminMesasPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-mesas'], queryFn: () => api.get<Mesa[]>('/app/mesas') });
  const [nombre, setNombre] = useState('');
  const [capacidad, setCapacidad] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function crear(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/app/mesas', { nombre, capacidad: capacidad ? Number(capacidad) : undefined });
      await queryClient.invalidateQueries({ queryKey: ['admin-mesas'] });
      await queryClient.invalidateQueries({ queryKey: ['mesas'] });
      setNombre('');
      setCapacidad('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la mesa.');
    }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Mesas</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.8rem', marginBottom: '1.4rem' }}>
        {data?.map((m) => (
          <Card key={m.id} style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700 }}>{m.nombre}</div>
            <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.78rem', margin: '0.3rem 0' }}>{m.capacidad ?? '—'} personas</div>
            <Badge tone={TONE[m.estado]}>{m.estado}</Badge>
          </Card>
        ))}
      </div>

      <Card>
        <h3 style={{ marginTop: 0 }}>Nueva mesa</h3>
        <form onSubmit={crear} style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-end' }}>
          <Field label="Nombre / número">
            <Input required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Mesa 5" />
          </Field>
          <Field label="Capacidad">
            <Input type="number" min={1} value={capacidad} onChange={(e) => setCapacidad(e.target.value)} placeholder="4" />
          </Field>
          <Button type="submit">Crear</Button>
        </form>
        {error && <div style={{ color: 'var(--moga-bad)', marginTop: '0.6rem', fontSize: '0.85rem' }}>{error}</div>}
      </Card>
    </div>
  );
}
