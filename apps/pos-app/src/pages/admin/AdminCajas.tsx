import { FormEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Field, Input } from '@moga/ui';
import { api, ApiError } from '../../lib/api';

interface Caja {
  id: string;
  nombre: string;
}

export function AdminCajasPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-cajas'], queryFn: () => api.get<Caja[]>('/app/caja/cajas') });
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function crear(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/app/caja/cajas', { nombre });
      await queryClient.invalidateQueries({ queryKey: ['admin-cajas'] });
      await queryClient.invalidateQueries({ queryKey: ['cajas'] });
      setNombre('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la caja.');
    }
  }

  return (
    <div style={{ maxWidth: 560 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Cajas</h1>

      <Card style={{ padding: 0, marginBottom: '1.4rem' }}>
        {data?.map((c) => (
          <div key={c.id} style={{ padding: '0.7rem 1.1rem', borderTop: '1px solid var(--moga-border)' }}>
            {c.nombre}
          </div>
        ))}
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Nueva caja</h3>
        <form onSubmit={crear} style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-end' }}>
          <Field label="Nombre">
            <Input required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Caja 2" />
          </Field>
          <Button type="submit">Crear</Button>
        </form>
        {error && <div style={{ color: 'var(--moga-bad)', marginTop: '0.6rem', fontSize: '0.85rem' }}>{error}</div>}
      </Card>
    </div>
  );
}
