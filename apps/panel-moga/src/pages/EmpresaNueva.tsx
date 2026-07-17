import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Input, Select } from '@moga/ui';
import { api, ApiError } from '../lib/api';

interface Plan {
  id: string;
  nombre: string;
  precioMensual: string;
}

export function EmpresaNuevaPage() {
  const navigate = useNavigate();
  const { data: planes } = useQuery({ queryKey: ['planes', 'activos'], queryFn: () => api.get<Plan[]>('/moga/planes?soloActivos=true') });

  const [form, setForm] = useState({
    nombreComercial: '',
    giro: '',
    telefono: '',
    email: '',
    ciudad: '',
    propietarioNombre: '',
    propietarioEmail: '',
    propietarioPassword: '',
    planId: '',
    precioMensual: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ email: string; passwordTemporal: string } | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const hoy = new Date();
      const renovacion = new Date(hoy);
      renovacion.setMonth(renovacion.getMonth() + 1);

      const res = await api.post<{ propietario: { email: string; passwordTemporal: string } }>('/moga/empresas', {
        empresa: {
          nombreComercial: form.nombreComercial,
          giro: form.giro || undefined,
          telefono: form.telefono || undefined,
          email: form.email || undefined,
          ciudad: form.ciudad || undefined,
          estado: 'PRUEBA',
        },
        propietario: {
          nombre: form.propietarioNombre,
          email: form.propietarioEmail,
          passwordTemporal: form.propietarioPassword,
        },
        comercial: {
          planId: form.planId,
          precioMensual: Number(form.precioMensual),
          fechaInicio: hoy.toISOString(),
          fechaProximaRenovacion: renovacion.toISOString(),
        },
      });
      setResultado(res.propietario);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la empresa.');
    } finally {
      setLoading(false);
    }
  }

  if (resultado) {
    return (
      <Card style={{ maxWidth: 480 }}>
        <h2 style={{ marginTop: 0 }}>Empresa creada</h2>
        <p style={{ color: 'var(--moga-text-dim)' }}>Comparte estas credenciales temporales con el propietario:</p>
        <div style={{ background: 'var(--moga-bg-elevated)', borderRadius: 8, padding: '1rem', fontFamily: 'var(--moga-font-mono)', fontSize: '0.85rem' }}>
          <div>Correo: {resultado.email}</div>
          <div>Contraseña: {resultado.passwordTemporal}</div>
        </div>
        <Button style={{ marginTop: '1.2rem' }} onClick={() => navigate('/empresas')}>
          Ir a empresas
        </Button>
      </Card>
    );
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: '1.4rem' }}>Agregar empresa</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
        <Card>
          <h3 style={{ marginTop: 0 }}>Datos de la empresa</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Nombre comercial">
              <Input required value={form.nombreComercial} onChange={(e) => update('nombreComercial', e.target.value)} />
            </Field>
            <Field label="Giro del negocio">
              <Input value={form.giro} onChange={(e) => update('giro', e.target.value)} placeholder="Taquería, cafetería…" />
            </Field>
            <Field label="Teléfono">
              <Input value={form.telefono} onChange={(e) => update('telefono', e.target.value)} />
            </Field>
            <Field label="Correo de la empresa">
              <Input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
            </Field>
            <Field label="Ciudad">
              <Input value={form.ciudad} onChange={(e) => update('ciudad', e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card>
          <h3 style={{ marginTop: 0 }}>Propietario</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Nombre completo">
              <Input required value={form.propietarioNombre} onChange={(e) => update('propietarioNombre', e.target.value)} />
            </Field>
            <Field label="Correo">
              <Input required type="email" value={form.propietarioEmail} onChange={(e) => update('propietarioEmail', e.target.value)} />
            </Field>
            <Field label="Contraseña temporal">
              <Input required value={form.propietarioPassword} onChange={(e) => update('propietarioPassword', e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card>
          <h3 style={{ marginTop: 0 }}>Configuración comercial</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Plan">
              <Select required value={form.planId} onChange={(e) => update('planId', e.target.value)}>
                <option value="">Selecciona un plan…</option>
                {planes?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} — ${p.precioMensual}/mes
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Precio mensual acordado">
              <Input required type="number" min={0} value={form.precioMensual} onChange={(e) => update('precioMensual', e.target.value)} />
            </Field>
          </div>
        </Card>

        {error && <div style={{ color: 'var(--moga-bad)' }}>{error}</div>}

        <Button type="submit" disabled={loading}>
          {loading ? 'Creando…' : 'Crear empresa'}
        </Button>
      </form>
    </div>
  );
}
