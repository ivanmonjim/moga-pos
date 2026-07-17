import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@moga/ui';

interface Variante {
  id: string;
  nombre: string;
  precioExtra: string;
}

interface Extra {
  id: string;
  nombre: string;
  precioExtra: string;
}

interface Producto {
  id: string;
  nombre: string;
  precio: string;
  variantes: Variante[];
  extras: Extra[];
}

export function AddItemModal({
  producto,
  onClose,
  onConfirm,
}: {
  producto: Producto;
  onClose: () => void;
  onConfirm: (data: { varianteId?: string; cantidad: number; extras: string[]; observaciones: string[] }) => void;
}) {
  const [varianteId, setVarianteId] = useState<string | undefined>(producto.variantes[0]?.id);
  const [extrasSeleccionados, setExtrasSeleccionados] = useState<string[]>([]);
  const [cantidad, setCantidad] = useState(1);
  const [nota, setNota] = useState('');
  const [notas, setNotas] = useState<string[]>([]);

  const precioUnitario = useMemo(() => {
    let precio = Number(producto.precio);
    if (varianteId) {
      const v = producto.variantes.find((x) => x.id === varianteId);
      if (v) precio += Number(v.precioExtra);
    }
    for (const nombre of extrasSeleccionados) {
      const e = producto.extras.find((x) => x.nombre === nombre);
      if (e) precio += Number(e.precioExtra);
    }
    return precio;
  }, [producto, varianteId, extrasSeleccionados]);

  function toggleExtra(nombre: string) {
    setExtrasSeleccionados((prev) => (prev.includes(nombre) ? prev.filter((n) => n !== nombre) : [...prev, nombre]));
  }

  function agregarNota() {
    if (!nota.trim()) return;
    setNotas((prev) => [...prev, nota.trim()]);
    setNota('');
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
      <Card style={{ width: 420, padding: '1.6rem', maxHeight: '85vh', overflow: 'auto' }}>
        <h2 style={{ marginTop: 0 }}>{producto.nombre}</h2>

        {producto.variantes.length > 0 && (
          <div style={{ marginBottom: '1.1rem' }}>
            <div className="moga-label">Variante</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {producto.variantes.map((v) => (
                <label key={v.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
                  <input type="radio" name="variante" checked={varianteId === v.id} onChange={() => setVarianteId(v.id)} />
                  {v.nombre} {Number(v.precioExtra) > 0 && <span style={{ color: 'var(--moga-text-dim)' }}>(+${v.precioExtra})</span>}
                </label>
              ))}
            </div>
          </div>
        )}

        {producto.extras.length > 0 && (
          <div style={{ marginBottom: '1.1rem' }}>
            <div className="moga-label">Extras</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {producto.extras.map((e) => (
                <label key={e.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
                  <input type="checkbox" checked={extrasSeleccionados.includes(e.nombre)} onChange={() => toggleExtra(e.nombre)} />
                  {e.nombre} <span style={{ color: 'var(--moga-text-dim)' }}>(+${e.precioExtra})</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginBottom: '1.1rem' }}>
          <div className="moga-label">Cantidad</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <Button variant="secondary" onClick={() => setCantidad((c) => Math.max(1, c - 1))} style={{ width: 36, padding: 0 }}>
              −
            </Button>
            <span style={{ fontWeight: 700, fontSize: '1.1rem', minWidth: 24, textAlign: 'center' }}>{cantidad}</span>
            <Button variant="secondary" onClick={() => setCantidad((c) => c + 1)} style={{ width: 36, padding: 0 }}>
              +
            </Button>
          </div>
        </div>

        <div style={{ marginBottom: '1.1rem' }}>
          <div className="moga-label">Notas (ej. sin cebolla)</div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Input value={nota} onChange={(e) => setNota(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), agregarNota())} />
            <Button variant="secondary" onClick={agregarNota} style={{ flexShrink: 0 }}>
              + Nota
            </Button>
          </div>
          {notas.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.6rem' }}>
              {notas.map((n, i) => (
                <span key={i} className="moga-badge moga-badge-neutral" style={{ cursor: 'pointer' }} onClick={() => setNotas((prev) => prev.filter((_, idx) => idx !== i))}>
                  {n} ×
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.2rem' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--moga-text-dim)' }}>
            Subtotal: <b style={{ color: 'var(--moga-text)' }}>${(precioUnitario * cantidad).toFixed(2)}</b>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={() => onConfirm({ varianteId, cantidad, extras: extrasSeleccionados, observaciones: notas })}>Agregar</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
