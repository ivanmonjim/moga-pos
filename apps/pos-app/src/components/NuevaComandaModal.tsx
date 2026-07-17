import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Input, Select } from '@moga/ui';
import { api } from '../lib/api';

interface Mesa {
  id: string;
  nombre: string;
  estado: 'LIBRE' | 'OCUPADA' | 'RESERVADA';
}

type TipoPedido = 'MESA' | 'LLEVAR' | 'DOMICILIO' | 'TELEFONO';

export function NuevaComandaModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (data: { tipoPedido: TipoPedido; mesaId?: string; clienteNombre?: string }) => void;
}) {
  const { data: mesas } = useQuery({ queryKey: ['mesas-disponibles'], queryFn: () => api.get<Mesa[]>('/app/mesas') });
  const [tipoPedido, setTipoPedido] = useState<TipoPedido>('MESA');
  const [mesaId, setMesaId] = useState('');
  const [clienteNombre, setClienteNombre] = useState('');

  const mesasLibres = mesas?.filter((m) => m.estado === 'LIBRE') ?? [];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
      <Card style={{ width: 380, padding: '1.6rem' }}>
        <h2 style={{ marginTop: 0 }}>Nueva comanda</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <Field label="Tipo de pedido">
            <Select value={tipoPedido} onChange={(e) => setTipoPedido(e.target.value as TipoPedido)}>
              <option value="MESA">Consumo en mesa</option>
              <option value="LLEVAR">Para llevar</option>
              <option value="DOMICILIO">A domicilio</option>
              <option value="TELEFONO">Pedido telefónico</option>
            </Select>
          </Field>

          {tipoPedido === 'MESA' && (
            <Field label="Mesa">
              <Select value={mesaId} onChange={(e) => setMesaId(e.target.value)}>
                <option value="">Sin asignar todavía</option>
                {mesasLibres.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          {(tipoPedido === 'DOMICILIO' || tipoPedido === 'LLEVAR' || tipoPedido === 'TELEFONO') && (
            <Field label="Nombre del cliente (opcional)">
              <Input value={clienteNombre} onChange={(e) => setClienteNombre(e.target.value)} />
            </Field>
          )}

          <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.4rem' }}>
            <Button variant="secondary" style={{ flex: 1 }} onClick={onClose}>
              Cancelar
            </Button>
            <Button
              style={{ flex: 1 }}
              onClick={() => onConfirm({ tipoPedido, mesaId: mesaId || undefined, clienteNombre: clienteNombre || undefined })}
            >
              Crear
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
