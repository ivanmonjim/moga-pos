import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Field, Input } from '@moga/ui';
import { api, ApiError } from '../lib/api';

interface TurnoActual {
  id: string;
  fondoInicial: string;
  abiertoEn: string;
}

interface CierreResultado {
  efectivoEsperado: string;
  efectivoContado: string;
  diferencia: string;
}

export function CerrarCajaPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: turno } = useQuery({ queryKey: ['turno-actual'], queryFn: () => api.get<TurnoActual | null>('/app/caja/turnos/actual') });
  const [efectivoContado, setEfectivoContado] = useState('');
  const [observacion, setObservacion] = useState('');
  const [resultado, setResultado] = useState<CierreResultado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function cerrar() {
    if (!turno) return;
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<CierreResultado>(`/app/caja/turnos/${turno.id}/cerrar`, {
        efectivoContado: Number(efectivoContado),
        observacion: observacion || undefined,
      });
      setResultado(res);
      await queryClient.invalidateQueries({ queryKey: ['turno-actual'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cerrar la caja.');
    } finally {
      setLoading(false);
    }
  }

  if (!turno && !resultado) {
    return (
      <div style={{ padding: '2rem' }}>
        <Card>No tienes un turno abierto.</Card>
      </div>
    );
  }

  if (resultado) {
    const diferencia = Number(resultado.diferencia);
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Card style={{ width: 380, padding: '2rem' }}>
          <h2 style={{ marginTop: 0 }}>Turno cerrado</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--moga-text-dim)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Efectivo esperado</span>
              <span style={{ color: 'var(--moga-text)' }}>${Number(resultado.efectivoEsperado).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Efectivo contado</span>
              <span style={{ color: 'var(--moga-text)' }}>${Number(resultado.efectivoContado).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
              <span>Diferencia</span>
              <span style={{ color: diferencia === 0 ? 'var(--moga-good)' : diferencia > 0 ? 'var(--moga-good)' : 'var(--moga-bad)' }}>
                {diferencia > 0 ? '+' : ''}${diferencia.toFixed(2)}
              </span>
            </div>
          </div>
          <Button style={{ marginTop: '1.4rem' }} onClick={() => navigate('/', { replace: true })}>
            Ir al inicio
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Card style={{ width: 380, padding: '2rem' }}>
        <h2 style={{ marginTop: 0 }}>Cerrar caja</h2>
        <p style={{ color: 'var(--moga-text-dim)', fontSize: '0.85rem', marginTop: 0 }}>
          Fondo inicial: ${Number(turno!.fondoInicial).toFixed(2)} · Abierto desde {new Date(turno!.abiertoEn).toLocaleTimeString('es-MX')}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Field label="Efectivo contado">
            <Input type="number" min={0} step="0.01" autoFocus value={efectivoContado} onChange={(e) => setEfectivoContado(e.target.value)} />
          </Field>
          <Field label="Observación (opcional)">
            <Input value={observacion} onChange={(e) => setObservacion(e.target.value)} />
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', fontSize: '0.85rem' }}>{error}</div>}
          <Button disabled={loading || !efectivoContado} onClick={cerrar}>
            {loading ? 'Cerrando…' : 'Cerrar caja'}
          </Button>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
        </div>
      </Card>
    </div>
  );
}
