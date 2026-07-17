import { FormEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Field, Input } from '@moga/ui';
import { api, ApiError } from '../../lib/api';

interface Categoria {
  id: string;
  nombre: string;
  orden: number;
  activo: boolean;
}

export function AdminCategoriasPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-categorias'], queryFn: () => api.get<Categoria[]>('/app/catalogo/categorias') });
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function crear(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/app/catalogo/categorias', { nombre });
      await queryClient.invalidateQueries({ queryKey: ['admin-categorias'] });
      await queryClient.invalidateQueries({ queryKey: ['categorias'] });
      setNombre('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la categoría.');
    }
  }

  async function toggleActivo(cat: Categoria) {
    await api.patch(`/app/catalogo/categorias/${cat.id}`, { activo: !cat.activo });
    await queryClient.invalidateQueries({ queryKey: ['admin-categorias'] });
    await queryClient.invalidateQueries({ queryKey: ['categorias'] });
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Categorías</h1>

      <Card style={{ padding: 0, marginBottom: '1.4rem' }}>
        {data?.map((c) => (
          <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.7rem 1.1rem', borderTop: '1px solid var(--moga-border)' }}>
            <span>{c.nombre}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
              <Badge tone={c.activo ? 'good' : 'neutral'}>{c.activo ? 'Activa' : 'Inactiva'}</Badge>
              <Button variant="ghost" onClick={() => toggleActivo(c)} style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}>
                {c.activo ? 'Desactivar' : 'Activar'}
              </Button>
            </div>
          </div>
        ))}
        {data?.length === 0 && <div style={{ padding: '1rem 1.1rem', color: 'var(--moga-text-dim)' }}>Sin categorías todavía.</div>}
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Nueva categoría</h3>
        <form onSubmit={crear} style={{ display: 'flex', gap: '0.7rem' }}>
          <Field label="Nombre">
            <Input required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Postres" />
          </Field>
          <Button type="submit" style={{ alignSelf: 'flex-end' }}>
            Crear
          </Button>
        </form>
        {error && <div style={{ color: 'var(--moga-bad)', marginTop: '0.6rem', fontSize: '0.85rem' }}>{error}</div>}
      </Card>
    </div>
  );
}
