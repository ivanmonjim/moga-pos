import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Input, Select } from '@moga/ui';
import { api } from '../lib/api';

interface Autorizador {
  id: string;
  nombre: string;
}

export interface AutorizacionResultado {
  autorizadoPorId: string;
  autorizadoPorPassword?: string;
  autorizadoPorPin?: string;
  motivo: string;
}

export function AutorizacionModal({
  titulo,
  pedirMotivo = true,
  onClose,
  onConfirm,
}: {
  titulo: string;
  pedirMotivo?: boolean;
  onClose: () => void;
  onConfirm: (data: AutorizacionResultado) => Promise<void> | void;
}) {
  const { data: autorizadores } = useQuery({ queryKey: ['autorizadores'], queryFn: () => api.get<Autorizador[]>('/app/comandas/autorizadores') });
  const [autorizadorId, setAutorizadorId] = useState('');
  const [credencial, setCredencial] = useState('');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function confirmar() {
    if (!autorizadorId || !credencial || (pedirMotivo && !motivo.trim())) {
      setError('Completa todos los campos.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const esPin = /^\d{4,6}$/.test(credencial);
      await onConfirm({
        autorizadoPorId: autorizadorId,
        autorizadoPorPin: esPin ? credencial : undefined,
        autorizadoPorPassword: esPin ? undefined : credencial,
        motivo,
      });
    } catch (err: any) {
      setError(err?.message ?? 'No se pudo autorizar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
      <Card style={{ width: 380, padding: '1.6rem' }}>
        <h2 style={{ marginTop: 0 }}>{titulo}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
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
            <Input type="password" autoFocus value={credencial} onChange={(e) => setCredencial(e.target.value)} />
          </Field>
          {pedirMotivo && (
            <Field label="Motivo">
              <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej. cliente cambió de opinión" />
            </Field>
          )}
          {error && <div style={{ color: 'var(--moga-bad)', fontSize: '0.85rem' }}>{error}</div>}
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Button variant="secondary" style={{ flex: 1 }} onClick={onClose}>
              Cancelar
            </Button>
            <Button style={{ flex: 1 }} disabled={loading} onClick={confirmar}>
              {loading ? 'Verificando…' : 'Autorizar'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
