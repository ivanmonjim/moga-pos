import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Input, Select } from '@moga/ui';
import { api, ApiError } from '../lib/api';

interface Autorizador {
  id: string;
  nombre: string;
}

export function DescuentoModal({ comandaId, onClose, onAplicado }: { comandaId: string; onClose: () => void; onAplicado: () => void }) {
  const { data: autorizadores } = useQuery({ queryKey: ['autorizadores'], queryFn: () => api.get<Autorizador[]>('/app/comandas/autorizadores') });
  const [tipo, setTipo] = useState<'PORCENTAJE' | 'MONTO'>('PORCENTAJE');
  const [valor, setValor] = useState('');
  const [motivo, setMotivo] = useState('');
  const [autorizadorId, setAutorizadorId] = useState('');
  const [credencial, setCredencial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function confirmar() {
    if (!valor || !motivo.trim() || !autorizadorId || !credencial) {
      setError('Completa todos los campos.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const esPin = /^\d{4,6}$/.test(credencial);
      await api.post(`/app/comandas/${comandaId}/descuento`, {
        tipo,
        valor: Number(valor),
        motivo,
        autorizadoPorId: autorizadorId,
        autorizadoPorPin: esPin ? credencial : undefined,
        autorizadoPorPassword: esPin ? undefined : credencial,
      });
      onAplicado();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo aplicar el descuento.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
      <Card style={{ width: 380, padding: '1.6rem' }}>
        <h2 style={{ marginTop: 0 }}>Aplicar descuento</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Field label="Tipo">
              <Select value={tipo} onChange={(e) => setTipo(e.target.value as 'PORCENTAJE' | 'MONTO')}>
                <option value="PORCENTAJE">Porcentaje (%)</option>
                <option value="MONTO">Monto fijo ($)</option>
              </Select>
            </Field>
            <Field label="Valor">
              <Input type="number" min={0} step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
            </Field>
          </div>
          <Field label="Motivo">
            <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej. cliente frecuente" />
          </Field>
          <Field label="Autoriza">
            <Select value={autorizadorId} onChange={(e) => setAutorizadorId(e.target.value)}>
              <option value="">Selecciona…</option>
              {autorizadores?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Contraseña o PIN">
            <Input type="password" value={credencial} onChange={(e) => setCredencial(e.target.value)} />
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', fontSize: '0.85rem' }}>{error}</div>}
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Button variant="secondary" style={{ flex: 1 }} onClick={onClose}>
              Cancelar
            </Button>
            <Button style={{ flex: 1 }} disabled={loading} onClick={confirmar}>
              {loading ? 'Aplicando…' : 'Aplicar'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
