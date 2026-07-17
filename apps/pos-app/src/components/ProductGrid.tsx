import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@moga/ui';
import { api } from '../lib/api';

interface Categoria {
  id: string;
  nombre: string;
}

interface Producto {
  id: string;
  nombre: string;
  precio: string;
  disponible: boolean;
  agotado: boolean;
  categoriaId: string;
  variantes: Array<{ id: string; nombre: string; precioExtra: string }>;
  extras: Array<{ id: string; nombre: string; precioExtra: string }>;
}

export function ProductGrid({ onAdd }: { onAdd: (producto: Producto) => void }) {
  const { data: categorias } = useQuery({ queryKey: ['categorias'], queryFn: () => api.get<Categoria[]>('/app/catalogo/categorias') });
  const { data: productos } = useQuery({ queryKey: ['productos'], queryFn: () => api.get<Producto[]>('/app/catalogo/productos') });

  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const filtrados = (productos ?? []).filter((p) => {
    if (categoriaId && p.categoriaId !== categoriaId) return false;
    if (busqueda && !p.nombre.toLowerCase().includes(busqueda.toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <div style={{ display: 'flex', gap: '0.7rem', padding: '1rem 1.2rem 0' }}>
        <Input placeholder="Buscar producto…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} style={{ maxWidth: 260 }} />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', padding: '1rem 1.2rem', flexWrap: 'wrap' }}>
        <button
          className="moga-btn"
          onClick={() => setCategoriaId(null)}
          style={{
            background: categoriaId === null ? 'var(--moga-gradient)' : 'var(--moga-surface-2)',
            color: categoriaId === null ? 'white' : 'var(--moga-text-dim)',
            padding: '0.4rem 0.9rem',
            fontSize: '0.82rem',
          }}
        >
          Todos
        </button>
        {categorias?.map((c) => (
          <button
            key={c.id}
            className="moga-btn"
            onClick={() => setCategoriaId(c.id)}
            style={{
              background: categoriaId === c.id ? 'var(--moga-gradient)' : 'var(--moga-surface-2)',
              color: categoriaId === c.id ? 'white' : 'var(--moga-text-dim)',
              padding: '0.4rem 0.9rem',
              fontSize: '0.82rem',
            }}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      <div
        style={{
          flex: 1,
          overflow: 'auto',
          padding: '0 1.2rem 1.2rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: '0.9rem',
          alignContent: 'start',
        }}
      >
        {filtrados.map((p) => {
          const disabled = p.agotado || !p.disponible;
          return (
            <button
              key={p.id}
              disabled={disabled}
              onClick={() => onAdd(p)}
              className="moga-card"
              style={{
                border: 'none',
                textAlign: 'left',
                padding: '0.9rem',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.45 : 1,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
                aspectRatio: '1 / 0.85',
                color: 'var(--moga-text)',
                font: 'inherit',
              }}
            >
              <div
                style={{
                  flex: 1,
                  borderRadius: 8,
                  background: 'var(--moga-surface-2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.6rem',
                }}
              >
                🍽️
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{p.nombre}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--moga-accent)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>${p.precio}</span>
                {disabled && <span style={{ fontSize: '0.68rem', color: 'var(--moga-bad)' }}>Agotado</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
