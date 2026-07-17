import { FormEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Field, Input, ScrollX } from '@moga/ui';
import { api, ApiError } from '../lib/api';

interface Plan {
  id: string;
  nombre: string;
  precioMensual: string;
  maxSucursales: number;
  maxUsuarios: number;
  maxCajas: number;
  activo: boolean;
}

const initialForm = { nombre: '', precioMensual: '', maxSucursales: '1', maxUsuarios: '5', maxCajas: '1' };

export function PlanesPage() {
  const queryClient = useQueryClient();
  const { data: planes } = useQuery({ queryKey: ['planes'], queryFn: () => api.get<Plan[]>('/moga/planes') });
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function crear(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/moga/planes', {
        nombre: form.nombre,
        precioMensual: Number(form.precioMensual),
        maxSucursales: Number(form.maxSucursales),
        maxUsuarios: Number(form.maxUsuarios),
        maxCajas: Number(form.maxCajas),
      });
      await queryClient.invalidateQueries({ queryKey: ['planes'] });
      setForm(initialForm);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear el plan.');
    } finally {
      setLoading(false);
    }
  }

  async function toggleActivo(plan: Plan) {
    await api.patch(`/moga/planes/${plan.id}`, { activo: !plan.activo });
    await queryClient.invalidateQueries({ queryKey: ['planes'] });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem', maxWidth: 900 }}>
      <h1 style={{ margin: 0, fontSize: '1.4rem' }}>Planes</h1>

      <Card style={{ padding: 0 }}>
       <ScrollX>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--moga-text-dim)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '0.9rem 1.2rem' }}>Plan</th>
              <th>Precio</th>
              <th>Sucursales</th>
              <th>Usuarios</th>
              <th>Cajas</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {planes?.map((p) => (
              <tr key={p.id} style={{ borderTop: '1px solid var(--moga-border)' }}>
                <td style={{ padding: '0.8rem 1.2rem', fontWeight: 600 }}>{p.nombre}</td>
                <td>${p.precioMensual}</td>
                <td>{p.maxSucursales}</td>
                <td>{p.maxUsuarios}</td>
                <td>{p.maxCajas}</td>
                <td>
                  <Badge tone={p.activo ? 'good' : 'neutral'}>{p.activo ? 'Activo' : 'Inactivo'}</Badge>
                </td>
                <td>
                  <Button variant="ghost" onClick={() => toggleActivo(p)} style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}>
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
        <h3 style={{ marginTop: 0 }}>Nuevo plan</h3>
        <form onSubmit={crear} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
          <Field label="Nombre">
            <Input required value={form.nombre} onChange={(e) => update('nombre', e.target.value)} />
          </Field>
          <Field label="Precio mensual">
            <Input required type="number" min={0} value={form.precioMensual} onChange={(e) => update('precioMensual', e.target.value)} />
          </Field>
          <div />
          <Field label="Máx. sucursales">
            <Input required type="number" min={1} value={form.maxSucursales} onChange={(e) => update('maxSucursales', e.target.value)} />
          </Field>
          <Field label="Máx. usuarios">
            <Input required type="number" min={1} value={form.maxUsuarios} onChange={(e) => update('maxUsuarios', e.target.value)} />
          </Field>
          <Field label="Máx. cajas">
            <Input required type="number" min={1} value={form.maxCajas} onChange={(e) => update('maxCajas', e.target.value)} />
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', gridColumn: '1 / -1' }}>{error}</div>}
          <Button type="submit" disabled={loading} style={{ gridColumn: '1 / -1' }}>
            {loading ? 'Creando…' : 'Crear plan'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
