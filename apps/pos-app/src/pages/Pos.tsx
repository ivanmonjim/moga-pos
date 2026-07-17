import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ProductGrid } from '../components/ProductGrid';
import { OrderPanel } from '../components/OrderPanel';
import { AddItemModal } from '../components/AddItemModal';
import { NuevaComandaModal } from '../components/NuevaComandaModal';
import { api } from '../lib/api';

interface ComandaResumen {
  id: string;
  numero: number;
  estado: string;
}

interface ProductoConVariantes {
  id: string;
  nombre: string;
  precio: string;
  variantes: Array<{ id: string; nombre: string; precioExtra: string }>;
  extras: Array<{ id: string; nombre: string; precioExtra: string }>;
}

export function PosPage() {
  const queryClient = useQueryClient();
  const { data: comandas } = useQuery({
    queryKey: ['comandas-activas'],
    queryFn: () => api.get<ComandaResumen[]>('/app/comandas'),
    refetchInterval: 5000,
  });

  const [comandaId, setComandaId] = useState<string | null>(null);
  const [productoModal, setProductoModal] = useState<ProductoConVariantes | null>(null);
  const [mostrarNuevaComanda, setMostrarNuevaComanda] = useState(false);

  useEffect(() => {
    if (!comandaId && comandas && comandas.length > 0) setComandaId(comandas[0].id);
  }, [comandas, comandaId]);

  const comanda = (comandas as any[] | undefined)?.find((c) => c.id === comandaId) ?? null;

  async function crearComanda(data: { tipoPedido: string; mesaId?: string; clienteNombre?: string }) {
    const nueva = await api.post<ComandaResumen>('/app/comandas', data);
    await queryClient.invalidateQueries({ queryKey: ['comandas-activas'] });
    await queryClient.invalidateQueries({ queryKey: ['mesas-disponibles'] });
    setComandaId(nueva.id);
    setMostrarNuevaComanda(false);
  }

  async function confirmarAgregarProducto(data: { varianteId?: string; cantidad: number; extras: string[]; observaciones: string[] }) {
    if (!comandaId || !productoModal) return;
    await api.post(`/app/comandas/${comandaId}/items`, {
      productoId: productoModal.id,
      varianteId: data.varianteId,
      cantidad: data.cantidad,
      extras: data.extras.map((nombre) => ({ nombre })),
      observaciones: data.observaciones,
    });
    await queryClient.invalidateQueries({ queryKey: ['comandas-activas'] });
    setProductoModal(null);
  }

  async function enviarCocina() {
    if (!comandaId) return;
    await api.post(`/app/comandas/${comandaId}/enviar-cocina`);
    await queryClient.invalidateQueries({ queryKey: ['comandas-activas'] });
  }

  function onCobrado() {
    setComandaId(null);
    queryClient.invalidateQueries({ queryKey: ['comandas-activas'] });
    queryClient.invalidateQueries({ queryKey: ['turno-actual'] });
    queryClient.invalidateQueries({ queryKey: ['mesas-disponibles'] });
  }

  return (
    <div style={{ flex: 1, display: 'flex', minWidth: 0 }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ display: 'flex', gap: '0.5rem', padding: '1rem 1.2rem 0', alignItems: 'center', flexWrap: 'wrap' }}>
          {comandas?.map((c) => (
            <button
              key={c.id}
              className="moga-btn"
              onClick={() => setComandaId(c.id)}
              style={{
                background: comandaId === c.id ? 'var(--moga-surface-hover)' : 'var(--moga-surface-2)',
                border: comandaId === c.id ? '1px solid var(--moga-accent)' : '1px solid transparent',
                color: 'var(--moga-text)',
                fontSize: '0.8rem',
                padding: '0.4rem 0.8rem',
              }}
            >
              #{String(c.numero).padStart(4, '0')}
            </button>
          ))}
          <button className="moga-btn moga-btn-secondary" style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }} onClick={() => setMostrarNuevaComanda(true)}>
            + Nueva comanda
          </button>
        </div>

        <ProductGrid onAdd={(producto) => setProductoModal(producto as ProductoConVariantes)} />
      </div>

      <OrderPanel comanda={(comanda as any) ?? null} onEnviarCocina={enviarCocina} onCobrado={onCobrado} />

      {productoModal && <AddItemModal producto={productoModal} onClose={() => setProductoModal(null)} onConfirm={confirmarAgregarProducto} />}
      {mostrarNuevaComanda && <NuevaComandaModal onClose={() => setMostrarNuevaComanda(false)} onConfirm={crearComanda} />}
    </div>
  );
}
