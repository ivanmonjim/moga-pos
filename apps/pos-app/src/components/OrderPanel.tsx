import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@moga/ui';
import { CobroModal } from './CobroModal';
import { AutorizacionModal, AutorizacionResultado } from './AutorizacionModal';
import { DescuentoModal } from './DescuentoModal';
import { api } from '../lib/api';

interface DetalleComanda {
  id: string;
  cantidad: number;
  precioUnitario: string;
  extrasJson: Array<{ nombre: string; precioExtra: number }>;
  producto: { nombre: string; impuestoPct: string };
  observaciones: Array<{ texto: string }>;
}

interface Descuento {
  tipo: 'PORCENTAJE' | 'MONTO';
  valor: string;
}

interface Comanda {
  id: string;
  numero: number;
  estado: string;
  mesa: { nombre: string } | null;
  detalles: DetalleComanda[];
  descuentos: Descuento[];
}

export function OrderPanel({
  comanda,
  onEnviarCocina,
  onCobrado,
}: {
  comanda: Comanda | null;
  onEnviarCocina: () => void;
  onCobrado: () => void;
}) {
  const queryClient = useQueryClient();
  const [showCobro, setShowCobro] = useState(false);
  const [showDescuento, setShowDescuento] = useState(false);
  const [itemACancelar, setItemACancelar] = useState<DetalleComanda | null>(null);

  const totales = useMemo(() => {
    if (!comanda) return { subtotal: 0, impuestos: 0, descuento: 0, total: 0 };
    let subtotal = 0;
    let impuestos = 0;
    for (const d of comanda.detalles) {
      const extras = d.extrasJson.reduce((acc, e) => acc + Number(e.precioExtra), 0);
      const linea = (Number(d.precioUnitario) + extras) * d.cantidad;
      subtotal += linea;
      impuestos += linea * (Number(d.producto.impuestoPct) / 100);
    }
    let descuento = comanda.descuentos.reduce((acc, d) => {
      const valor = Number(d.valor);
      return acc + (d.tipo === 'PORCENTAJE' ? (subtotal + impuestos) * (valor / 100) : valor);
    }, 0);
    descuento = Math.min(descuento, subtotal + impuestos);
    return { subtotal, impuestos, descuento, total: subtotal + impuestos - descuento };
  }, [comanda]);

  async function quitarSinFriccion(detalle: DetalleComanda) {
    if (!comanda) return;
    await api.delete(`/app/comandas/${comanda.id}/items/${detalle.id}`);
    await queryClient.invalidateQueries({ queryKey: ['comandas-activas'] });
  }

  async function cancelarConAutorizacion(detalle: DetalleComanda, auth: AutorizacionResultado) {
    if (!comanda) return;
    await api.post(`/app/comandas/${comanda.id}/cancelar-producto`, {
      detalleComandaId: detalle.id,
      cantidad: detalle.cantidad,
      motivo: auth.motivo,
      autorizadoPorId: auth.autorizadoPorId,
      autorizadoPorPassword: auth.autorizadoPorPassword,
      autorizadoPorPin: auth.autorizadoPorPin,
    });
    await queryClient.invalidateQueries({ queryKey: ['comandas-activas'] });
    setItemACancelar(null);
  }

  function onClickQuitar(detalle: DetalleComanda) {
    if (!comanda) return;
    if (comanda.estado === 'ABIERTA') {
      quitarSinFriccion(detalle);
    } else {
      setItemACancelar(detalle);
    }
  }

  if (!comanda) {
    return (
      <div style={{ width: 300, borderLeft: '1px solid var(--moga-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--moga-text-dim)', padding: '1rem' }}>
        Selecciona o crea una comanda
      </div>
    );
  }

  return (
    <div style={{ width: 300, borderLeft: '1px solid var(--moga-border)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      <div style={{ padding: '1rem 1.1rem', borderBottom: '1px solid var(--moga-border)' }}>
        <div style={{ fontWeight: 700 }}>Comanda #{String(comanda.numero).padStart(4, '0')}</div>
        <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.8rem' }}>{comanda.mesa?.nombre ?? 'Para llevar'} · {comanda.estado}</div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '0.6rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {comanda.detalles.length === 0 && <div style={{ color: 'var(--moga-text-faint)', fontSize: '0.85rem', marginTop: '1rem' }}>Sin productos aún.</div>}
        {comanda.detalles.map((d) => (
          <div key={d.id} style={{ background: 'var(--moga-surface-2)', borderRadius: 8, padding: '0.55rem 0.7rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.4rem' }}>
              <span>
                {d.cantidad}× {d.producto.nombre}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>${(Number(d.precioUnitario) * d.cantidad).toFixed(2)}</span>
                <button
                  onClick={() => onClickQuitar(d)}
                  title={comanda.estado === 'ABIERTA' ? 'Quitar' : 'Cancelar (requiere autorización)'}
                  style={{ background: 'none', border: 'none', color: 'var(--moga-text-faint)', cursor: 'pointer', fontSize: '0.9rem', lineHeight: 1, padding: 0 }}
                >
                  ✕
                </button>
              </div>
            </div>
            {d.extrasJson.map((ex, i) => (
              <div key={i} style={{ color: 'var(--moga-text-dim)', fontSize: '0.76rem' }}>
                + {ex.nombre}
              </div>
            ))}
            {d.observaciones.map((o, i) => (
              <div key={i} style={{ color: 'var(--moga-text-faint)', fontSize: '0.76rem', fontStyle: 'italic' }}>
                {o.texto}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ padding: '1rem 1.1rem', borderTop: '1px solid var(--moga-border)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--moga-text-dim)', fontSize: '0.85rem' }}>
          <span>Subtotal</span>
          <span>${totales.subtotal.toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--moga-text-dim)', fontSize: '0.85rem' }}>
          <span>Impuestos</span>
          <span>${totales.impuestos.toFixed(2)}</span>
        </div>
        {totales.descuento > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--moga-good)', fontSize: '0.85rem' }}>
            <span>Descuento</span>
            <span>−${totales.descuento.toFixed(2)}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.05rem', marginTop: '0.3rem' }}>
          <span>Total</span>
          <span style={{ color: 'var(--moga-accent)' }}>${totales.total.toFixed(2)}</span>
        </div>

        <button
          onClick={() => setShowDescuento(true)}
          disabled={comanda.detalles.length === 0}
          className="moga-btn moga-btn-ghost"
          style={{ fontSize: '0.78rem', padding: '0.3rem 0', justifyContent: 'flex-start' }}
        >
          + Aplicar descuento
        </button>

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
          <Button variant="secondary" style={{ flex: 1 }} disabled={comanda.detalles.length === 0} onClick={onEnviarCocina}>
            Enviar a cocina
          </Button>
        </div>
        <Button style={{ marginTop: '0.4rem' }} disabled={comanda.detalles.length === 0} onClick={() => setShowCobro(true)}>
          Cobrar
        </Button>
      </div>

      {showDescuento && (
        <DescuentoModal
          comandaId={comanda.id}
          onClose={() => setShowDescuento(false)}
          onAplicado={() => {
            setShowDescuento(false);
            queryClient.invalidateQueries({ queryKey: ['comandas-activas'] });
          }}
        />
      )}

      {showCobro && (
        <CobroModal
          comandaId={comanda.id}
          totalEstimado={totales.total}
          onClose={() => setShowCobro(false)}
          onCobrado={() => {
            setShowCobro(false);
            onCobrado();
          }}
        />
      )}

      {itemACancelar && (
        <AutorizacionModal
          titulo={`Cancelar ${itemACancelar.cantidad}× ${itemACancelar.producto.nombre}`}
          onClose={() => setItemACancelar(null)}
          onConfirm={(auth) => cancelarConAutorizacion(itemACancelar, auth)}
        />
      )}
    </div>
  );
}
