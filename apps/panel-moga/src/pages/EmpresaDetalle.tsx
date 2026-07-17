import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, EstadoEmpresaBadge, Field, Input } from '@moga/ui';
import { api, ApiError } from '../lib/api';

interface EmpresaDetalleData {
  id: string;
  nombreComercial: string;
  estado: string;
  ciudad: string | null;
  telefono: string | null;
  email: string | null;
  observacionesInternas: string | null;
  sucursales: Array<{ id: string; nombre: string; activo: boolean }>;
  usuarios: Array<{ id: string; nombre: string; email: string; rol: { nombre: string } }>;
  suscripcion: { plan: { nombre: string }; fechaProximaRenovacion: string } | null;
}

const ESTADOS = ['ACTIVA', 'INACTIVA', 'PRUEBA', 'CANCELADA'] as const;

export function EmpresaDetallePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['empresa', id],
    queryFn: () => api.get<EmpresaDetalleData>(`/moga/empresas/${id}`),
    enabled: !!id,
  });

  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [nuevaSucursal, setNuevaSucursal] = useState('');
  const [sucursalError, setSucursalError] = useState<string | null>(null);
  const [resetInfo, setResetInfo] = useState<{ email: string; passwordTemporal: string } | null>(null);
  const [motivoSoporte, setMotivoSoporte] = useState('');
  const [errorSoporte, setErrorSoporte] = useState<string | null>(null);
  const [entrandoSoporte, setEntrandoSoporte] = useState(false);

  async function entrarComoSoporte() {
    if (!motivoSoporte.trim()) {
      setErrorSoporte('Indica el motivo de la visita de soporte.');
      return;
    }
    setEntrandoSoporte(true);
    setErrorSoporte(null);
    try {
      await api.post(`/moga/soporte/${id}/iniciar`, { motivo: motivoSoporte });
      navigate(`/soporte/${id}`);
    } catch (err) {
      setErrorSoporte(err instanceof ApiError ? err.message : 'No se pudo iniciar la sesión de soporte.');
    } finally {
      setEntrandoSoporte(false);
    }
  }

  async function cambiarEstado(estado: string) {
    if (!motivo.trim()) {
      setError('Indica un motivo antes de cambiar el estado.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/moga/empresas/${id}/estado`, { estado, motivo });
      await queryClient.invalidateQueries({ queryKey: ['empresa', id] });
      setMotivo('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar el estado.');
    } finally {
      setSaving(false);
    }
  }

  async function agregarSucursal() {
    if (!nuevaSucursal.trim()) return;
    setSucursalError(null);
    try {
      await api.post(`/moga/empresas/${id}/sucursales`, { nombre: nuevaSucursal });
      await queryClient.invalidateQueries({ queryKey: ['empresa', id] });
      setNuevaSucursal('');
    } catch (err) {
      setSucursalError(err instanceof ApiError ? err.message : 'No se pudo crear la sucursal.');
    }
  }

  async function resetearPassword(usuarioId: string) {
    const res = await api.post<{ email: string; passwordTemporal: string }>(`/moga/empresas/${id}/usuarios/${usuarioId}/reset-password`);
    setResetInfo(res);
  }

  if (isLoading || !data) return <div>Cargando…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem', maxWidth: 780 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{data.nombreComercial}</h1>
          <div style={{ color: 'var(--moga-text-dim)' }}>{data.ciudad ?? '—'}</div>
        </div>
        <EstadoEmpresaBadge estado={data.estado} />
      </div>

      <Card>
        <h3 style={{ marginTop: 0 }}>Cambiar estado</h3>
        <p style={{ color: 'var(--moga-text-dim)', fontSize: '0.85rem', marginTop: 0 }}>
          El cambio es siempre manual. Mientras la empresa esté INACTIVA sus usuarios no pueden operar el punto de venta, pero todos sus
          datos se conservan intactos.
        </p>
        <Field label="Motivo (obligatorio)">
          <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej. pago pendiente, solicitud del cliente…" />
        </Field>
        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          {ESTADOS.map((estado) => (
            <Button key={estado} variant={estado === data.estado ? 'secondary' : 'ghost'} disabled={saving || estado === data.estado} onClick={() => cambiarEstado(estado)}>
              {estado}
            </Button>
          ))}
        </div>
        {error && <div style={{ color: 'var(--moga-bad)', marginTop: '0.6rem' }}>{error}</div>}
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Modo soporte</h3>
        <p style={{ color: 'var(--moga-text-dim)', fontSize: '0.85rem', marginTop: 0 }}>
          Consulta temporalmente el entorno de esta empresa para ayudarle a resolver un problema. La entrada, el motivo y la salida quedan
          registrados en auditoría. Nunca verás contraseñas.
        </p>
        <Field label="Motivo de la visita">
          <Input value={motivoSoporte} onChange={(e) => setMotivoSoporte(e.target.value)} placeholder="Ej. el cliente reporta que no puede cobrar" />
        </Field>
        {errorSoporte && <div style={{ color: 'var(--moga-bad)', fontSize: '0.85rem', marginTop: '0.5rem' }}>{errorSoporte}</div>}
        <Button style={{ marginTop: '1rem' }} disabled={entrandoSoporte} onClick={entrarComoSoporte}>
          {entrandoSoporte ? 'Entrando…' : 'Entrar como soporte'}
        </Button>
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Suscripción</h3>
        <div style={{ color: 'var(--moga-text-dim)' }}>
          Plan: <b style={{ color: 'var(--moga-text)' }}>{data.suscripcion?.plan.nombre ?? '—'}</b> · Próxima renovación:{' '}
          {data.suscripcion ? new Date(data.suscripcion.fechaProximaRenovacion).toLocaleDateString('es-MX') : '—'}
        </div>
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Sucursales</h3>
        {data.sucursales.map((s) => (
          <div key={s.id} style={{ padding: '0.4rem 0', borderTop: '1px solid var(--moga-border)' }}>
            {s.nombre} {s.activo ? '' : <span style={{ color: 'var(--moga-bad)' }}>(inactiva)</span>}
          </div>
        ))}
        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem' }}>
          <Input placeholder="Nombre de la nueva sucursal" value={nuevaSucursal} onChange={(e) => setNuevaSucursal(e.target.value)} />
          <Button variant="secondary" onClick={agregarSucursal} style={{ flexShrink: 0 }}>
            + Agregar
          </Button>
        </div>
        {sucursalError && <div style={{ color: 'var(--moga-bad)', marginTop: '0.5rem', fontSize: '0.85rem' }}>{sucursalError}</div>}
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Usuarios</h3>
        {data.usuarios.map((u) => (
          <div key={u.id} style={{ padding: '0.5rem 0', borderTop: '1px solid var(--moga-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{u.nombre} <span style={{ color: 'var(--moga-text-faint)' }}>({u.email})</span></span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <span style={{ color: 'var(--moga-text-dim)' }}>{u.rol.nombre}</span>
              <Button variant="ghost" onClick={() => resetearPassword(u.id)} style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}>
                Restablecer contraseña
              </Button>
            </div>
          </div>
        ))}
        {resetInfo && (
          <div style={{ marginTop: '1rem', background: 'var(--moga-bg-elevated)', borderRadius: 8, padding: '1rem', fontFamily: 'var(--moga-font-mono)', fontSize: '0.85rem' }}>
            Nueva contraseña para {resetInfo.email}: <b>{resetInfo.passwordTemporal}</b>
          </div>
        )}
      </Card>
    </div>
  );
}
