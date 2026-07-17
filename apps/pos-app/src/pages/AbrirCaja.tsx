import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Input, Select } from '@moga/ui';
import { api, ApiError } from '../lib/api';

interface Caja {
  id: string;
  nombre: string;
}

export function AbrirCajaPage() {
  const navigate = useNavigate();
  const { data: cajas } = useQuery({ queryKey: ['cajas'], queryFn: () => api.get<Caja[]>('/app/caja/cajas') });
  const [cajaId, setCajaId] = useState('');
  const [fondoInicial, setFondoInicial] = useState('');
  const [observacion, setObservacion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/app/caja/turnos/abrir', { cajaId, fondoInicial: Number(fondoInicial), observacion: observacion || undefined });
      navigate('/pos', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo abrir la caja.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--moga-bg)' }}>
      <Card style={{ width: 380, padding: '2rem' }}>
        <h2 style={{ marginTop: 0 }}>Abrir caja</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Field label="Caja">
            <Select required value={cajaId} onChange={(e) => setCajaId(e.target.value)}>
              <option value="">Selecciona una caja…</option>
              {cajas?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Fondo inicial">
            <Input required type="number" min={0} step="0.01" value={fondoInicial} onChange={(e) => setFondoInicial(e.target.value)} placeholder="500.00" />
          </Field>
          <Field label="Observación (opcional)">
            <Input value={observacion} onChange={(e) => setObservacion(e.target.value)} />
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', fontSize: '0.85rem' }}>{error}</div>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Abriendo…' : 'Abrir caja'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate('/')}>
            Cancelar
          </Button>
        </form>
      </Card>
    </div>
  );
}
