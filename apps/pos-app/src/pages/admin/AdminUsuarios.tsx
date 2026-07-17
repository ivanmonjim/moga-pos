import { FormEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Field, Input, Select } from '@moga/ui';
import { api, ApiError } from '../../lib/api';

interface Rol {
  id: string;
  nombre: string;
  clave: string | null;
}

interface Usuario {
  id: string;
  nombre: string;
  email: string;
  activo: boolean;
  rol: { nombre: string };
  sucursal: { nombre: string } | null;
}

const initialForm = { nombre: '', email: '', password: '', pin: '', rolId: '' };

export function AdminUsuariosPage() {
  const queryClient = useQueryClient();
  const { data: roles } = useQuery({ queryKey: ['roles'], queryFn: () => api.get<Rol[]>('/app/roles') });
  const { data: usuarios } = useQuery({ queryKey: ['usuarios'], queryFn: () => api.get<Usuario[]>('/app/usuarios') });
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function crear(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/app/usuarios', {
        nombre: form.nombre,
        email: form.email,
        password: form.password,
        pin: form.pin || undefined,
        rolId: form.rolId,
      });
      await queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      setForm(initialForm);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear el usuario.');
    }
  }

  async function toggleActivo(u: Usuario) {
    await api.patch(`/app/usuarios/${u.id}`, { activo: !u.activo });
    await queryClient.invalidateQueries({ queryKey: ['usuarios'] });
  }

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Usuarios</h1>

      <Card style={{ padding: 0, marginBottom: '1.4rem' }}>
        {usuarios?.map((u) => (
          <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.7rem 1.1rem', borderTop: '1px solid var(--moga-border)' }}>
            <div>
              <div style={{ fontWeight: 600 }}>{u.nombre}</div>
              <div style={{ color: 'var(--moga-text-faint)', fontSize: '0.78rem' }}>
                {u.email} · {u.rol.nombre} · {u.sucursal?.nombre ?? 'Todas las sucursales'}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
              <Badge tone={u.activo ? 'good' : 'bad'}>{u.activo ? 'Activo' : 'Inactivo'}</Badge>
              <Button variant="ghost" onClick={() => toggleActivo(u)} style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}>
                {u.activo ? 'Desactivar' : 'Activar'}
              </Button>
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Nuevo empleado</h3>
        <form onSubmit={crear} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
          <Field label="Nombre completo">
            <Input required value={form.nombre} onChange={(e) => update('nombre', e.target.value)} />
          </Field>
          <Field label="Correo">
            <Input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
          </Field>
          <Field label="Contraseña temporal">
            <Input required value={form.password} onChange={(e) => update('password', e.target.value)} />
          </Field>
          <Field label="PIN (opcional)">
            <Input value={form.pin} onChange={(e) => update('pin', e.target.value)} placeholder="4 dígitos" />
          </Field>
          <Field label="Rol">
            <Select required value={form.rolId} onChange={(e) => update('rolId', e.target.value)}>
              <option value="">Selecciona…</option>
              {roles?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </Select>
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', gridColumn: '1 / -1' }}>{error}</div>}
          <Button type="submit" style={{ gridColumn: '1 / -1' }}>
            Crear empleado
          </Button>
        </form>
      </Card>
    </div>
  );
}
