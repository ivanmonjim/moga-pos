import { FormEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Field, Input, ScrollX, Select } from '@moga/ui';
import { api, ApiError } from '../../lib/api';

interface Categoria {
  id: string;
  nombre: string;
}

interface Producto {
  id: string;
  nombre: string;
  precio: string;
  impuestoPct: string;
  disponible: boolean;
  agotado: boolean;
  activo: boolean;
  categoria: { nombre: string };
}

const initialForm = { nombre: '', categoriaId: '', precio: '', impuestoPct: '16' };

export function AdminProductosPage() {
  const queryClient = useQueryClient();
  const { data: categorias } = useQuery({ queryKey: ['admin-categorias'], queryFn: () => api.get<Categoria[]>('/app/catalogo/categorias') });
  const { data: productos } = useQuery({ queryKey: ['admin-productos'], queryFn: () => api.get<Producto[]>('/app/catalogo/productos') });
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function crear(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/app/catalogo/productos', {
        nombre: form.nombre,
        categoriaId: form.categoriaId,
        precio: Number(form.precio),
        impuestoPct: Number(form.impuestoPct),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-productos'] });
      await queryClient.invalidateQueries({ queryKey: ['productos'] });
      setForm(initialForm);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear el producto.');
    }
  }

  async function marcar(producto: Producto, campo: 'agotado' | 'activo', valor: boolean) {
    await api.patch(`/app/catalogo/productos/${producto.id}`, { [campo]: valor });
    await queryClient.invalidateQueries({ queryKey: ['admin-productos'] });
    await queryClient.invalidateQueries({ queryKey: ['productos'] });
  }

  return (
    <div style={{ maxWidth: 780 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Productos</h1>

      <Card style={{ padding: 0, marginBottom: '1.4rem' }}>
       <ScrollX>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--moga-text-dim)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '0.7rem 1.1rem' }}>Producto</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {productos?.map((p) => (
              <tr key={p.id} style={{ borderTop: '1px solid var(--moga-border)' }}>
                <td style={{ padding: '0.6rem 1.1rem' }}>{p.nombre}</td>
                <td style={{ color: 'var(--moga-text-dim)' }}>{p.categoria.nombre}</td>
                <td>${p.precio}</td>
                <td>
                  <Badge tone={p.agotado ? 'bad' : p.activo ? 'good' : 'neutral'}>
                    {p.agotado ? 'Agotado' : p.activo ? 'Disponible' : 'Inactivo'}
                  </Badge>
                </td>
                <td>
                  <Button variant="ghost" style={{ fontSize: '0.76rem', padding: '0.25rem 0.5rem' }} onClick={() => marcar(p, 'agotado', !p.agotado)}>
                    {p.agotado ? 'Marcar disponible' : 'Marcar agotado'}
                  </Button>
                  <Button variant="ghost" style={{ fontSize: '0.76rem', padding: '0.25rem 0.5rem' }} onClick={() => marcar(p, 'activo', !p.activo)}>
                    {p.activo ? 'Desactivar' : 'Activar'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
       </ScrollX>
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Nuevo producto</h3>
        <form onSubmit={crear} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
          <Field label="Nombre">
            <Input required value={form.nombre} onChange={(e) => update('nombre', e.target.value)} />
          </Field>
          <Field label="Categoría">
            <Select required value={form.categoriaId} onChange={(e) => update('categoriaId', e.target.value)}>
              <option value="">Selecciona…</option>
              {categorias?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Precio">
            <Input required type="number" min={0} step="0.01" value={form.precio} onChange={(e) => update('precio', e.target.value)} />
          </Field>
          <Field label="Impuesto (%)">
            <Input required type="number" min={0} step="0.01" value={form.impuestoPct} onChange={(e) => update('impuestoPct', e.target.value)} />
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', gridColumn: '1 / -1' }}>{error}</div>}
          <Button type="submit" style={{ gridColumn: '1 / -1' }}>
            Crear producto
          </Button>
        </form>
      </Card>
    </div>
  );
}
