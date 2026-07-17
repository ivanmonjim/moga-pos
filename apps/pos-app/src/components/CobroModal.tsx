import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Input, Select } from '@moga/ui';
import { api, ApiError } from '../lib/api';

type Metodo = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO' | 'CORTESIA';
type MetodoParcial = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO';

interface Autorizador {
  id: string;
  nombre: string;
}

function nuevaIdempotencyKey() {
  return `pos-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function CobroModal({
  comandaId,
  totalEstimado,
  onClose,
  onCobrado,
}: {
  comandaId: string;
  totalEstimado: number;
  onClose: () => void;
  onCobrado: () => void;
}) {
  const { data: autorizadores } = useQuery({ queryKey: ['autorizadores'], queryFn: () => api.get<Autorizador[]>('/app/comandas/autorizadores') });
  const [dividiendo, setDividiendo] = useState(false);

  const [metodo, setMetodo] = useState<Metodo>('EFECTIVO');
  const [montoRecibido, setMontoRecibido] = useState('');
  const [montoEfectivoMixto, setMontoEfectivoMixto] = useState('');
  const [montoNoEfectivoMixto, setMontoNoEfectivoMixto] = useState('');
  const [autorizadorId, setAutorizadorId] = useState('');
  const [credencial, setCredencial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // --- División de cuenta ---
  const [numeroPartes, setNumeroPartes] = useState('2');
  const [saldoPendiente, setSaldoPendiente] = useState(totalEstimado);
  const [metodoParcial, setMetodoParcial] = useState<MetodoParcial>('EFECTIVO');
  const [montoParte, setMontoParte] = useState(() => (totalEstimado / 2).toFixed(2));
  const [recibidoParte, setRecibidoParte] = useState('');
  const [efectivoMixtoParte, setEfectivoMixtoParte] = useState('');
  const [noEfectivoMixtoParte, setNoEfectivoMixtoParte] = useState('');
  const [partesCobradas, setPartesCobradas] = useState(0);

  const cambio = useMemo(() => {
    const recibido = Number(montoRecibido || 0);
    return metodo === 'EFECTIVO' ? Math.max(0, recibido - totalEstimado) : 0;
  }, [montoRecibido, metodo, totalEstimado]);

  const cambioParte = useMemo(() => {
    const recibido = Number(recibidoParte || 0);
    const monto = Number(montoParte || 0);
    return metodoParcial === 'EFECTIVO' ? Math.max(0, recibido - monto) : 0;
  }, [recibidoParte, montoParte, metodoParcial]);

  function activarDivision() {
    setDividiendo(true);
    const n = Math.max(2, Number(numeroPartes) || 2);
    setMontoParte((totalEstimado / n).toFixed(2));
  }

  function actualizarNumeroPartes(valor: string) {
    setNumeroPartes(valor);
    const n = Math.max(1, Number(valor) || 1);
    setMontoParte((saldoPendiente / n).toFixed(2));
  }

  async function confirmar() {
    setError(null);
    if (metodo === 'CORTESIA' && (!autorizadorId || !credencial)) {
      setError('Una cortesía requiere autorización.');
      return;
    }
    setLoading(true);
    try {
      const esPin = /^\d{4,6}$/.test(credencial);
      await api.post(`/app/comandas/${comandaId}/cobrar`, {
        metodoPago: metodo,
        montoRecibido: metodo === 'EFECTIVO' ? Number(montoRecibido) : undefined,
        montoEfectivoMixto: metodo === 'MIXTO' ? Number(montoEfectivoMixto) : undefined,
        montoNoEfectivoMixto: metodo === 'MIXTO' ? Number(montoNoEfectivoMixto) : undefined,
        autorizadoPorId: metodo === 'CORTESIA' ? autorizadorId : undefined,
        autorizadoPorPin: metodo === 'CORTESIA' && esPin ? credencial : undefined,
        autorizadoPorPassword: metodo === 'CORTESIA' && !esPin ? credencial : undefined,
        idempotencyKey: nuevaIdempotencyKey(),
      });
      onCobrado();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cobrar.');
    } finally {
      setLoading(false);
    }
  }

  async function cobrarParte() {
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ saldoPendiente: number; comandaPagada: boolean }>(`/app/comandas/${comandaId}/cobrar-parcial`, {
        metodoPago: metodoParcial,
        monto: Number(montoParte),
        montoRecibido: metodoParcial === 'EFECTIVO' ? Number(recibidoParte) : undefined,
        montoEfectivoMixto: metodoParcial === 'MIXTO' ? Number(efectivoMixtoParte) : undefined,
        montoNoEfectivoMixto: metodoParcial === 'MIXTO' ? Number(noEfectivoMixtoParte) : undefined,
        idempotencyKey: nuevaIdempotencyKey(),
      });
      if (res.comandaPagada) {
        onCobrado();
        return;
      }
      setSaldoPendiente(res.saldoPendiente);
      setPartesCobradas((n) => n + 1);
      setRecibidoParte('');
      setEfectivoMixtoParte('');
      setNoEfectivoMixtoParte('');
      const partesRestantes = Math.max(1, Number(numeroPartes) - (partesCobradas + 1));
      setMontoParte((res.saldoPendiente / partesRestantes).toFixed(2));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cobrar esta parte.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <Card style={{ width: 420, padding: '1.6rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 style={{ marginTop: 0 }}>{dividiendo ? 'Dividir cuenta' : 'Cobrar'}</h2>
          {!dividiendo && (
            <button className="moga-btn moga-btn-ghost" style={{ fontSize: '0.78rem', padding: '0.2rem 0.5rem' }} onClick={activarDivision}>
              Dividir cuenta
            </button>
          )}
        </div>

        {!dividiendo ? (
          <>
            <div style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1rem', fontVariantNumeric: 'tabular-nums' }}>
              ${totalEstimado.toFixed(2)}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.2rem', flexWrap: 'wrap' }}>
              {(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'MIXTO', 'CORTESIA'] as Metodo[]).map((m) => (
                <button
                  key={m}
                  className="moga-btn"
                  onClick={() => setMetodo(m)}
                  style={{
                    background: metodo === m ? 'var(--moga-gradient)' : 'var(--moga-surface-2)',
                    color: metodo === m ? 'white' : 'var(--moga-text-dim)',
                    fontSize: '0.8rem',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>

            {metodo === 'EFECTIVO' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <Field label="Monto recibido">
                  <Input type="number" min={0} step="0.01" autoFocus value={montoRecibido} onChange={(e) => setMontoRecibido(e.target.value)} />
                </Field>
                <div style={{ color: 'var(--moga-text-dim)' }}>
                  Cambio: <b style={{ color: 'var(--moga-accent)' }}>${cambio.toFixed(2)}</b>
                </div>
              </div>
            )}

            {metodo === 'MIXTO' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <Field label="Parte en efectivo">
                  <Input type="number" min={0} step="0.01" value={montoEfectivoMixto} onChange={(e) => setMontoEfectivoMixto(e.target.value)} />
                </Field>
                <Field label="Parte con tarjeta / transferencia">
                  <Input type="number" min={0} step="0.01" value={montoNoEfectivoMixto} onChange={(e) => setMontoNoEfectivoMixto(e.target.value)} />
                </Field>
              </div>
            )}

            {metodo === 'CORTESIA' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <p style={{ margin: 0, color: 'var(--moga-text-dim)', fontSize: '0.85rem' }}>
                  Se condona el total de la cuenta. Requiere autorización de un encargado, administrador o propietario.
                </p>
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
              </div>
            )}

            {error && <div style={{ color: 'var(--moga-bad)', marginTop: '0.8rem', fontSize: '0.85rem' }}>{error}</div>}

            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.4rem' }}>
              <Button variant="secondary" style={{ flex: 1 }} onClick={onClose}>
                Cancelar
              </Button>
              <Button style={{ flex: 1 }} disabled={loading} onClick={confirmar}>
                {loading ? 'Cobrando…' : 'Confirmar cobro'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.85rem' }}>
                Total de la cuenta
                <div style={{ color: 'var(--moga-text)', fontWeight: 700, fontSize: '1.1rem' }}>${totalEstimado.toFixed(2)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: 'var(--moga-text-dim)', fontSize: '0.85rem' }}>Saldo pendiente</div>
                <div style={{ color: 'var(--moga-accent)', fontWeight: 800, fontSize: '1.1rem' }}>${saldoPendiente.toFixed(2)}</div>
              </div>
            </div>

            {partesCobradas > 0 && (
              <div style={{ color: 'var(--moga-good)', fontSize: '0.8rem', marginBottom: '0.8rem' }}>{partesCobradas} parte(s) ya cobrada(s).</div>
            )}

            <Field label="Dividir entre (personas)">
              <Input type="number" min={1} value={numeroPartes} onChange={(e) => actualizarNumeroPartes(e.target.value)} />
            </Field>

            <div style={{ display: 'flex', gap: '0.5rem', margin: '0.9rem 0', flexWrap: 'wrap' }}>
              {(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'MIXTO'] as MetodoParcial[]).map((m) => (
                <button
                  key={m}
                  className="moga-btn"
                  onClick={() => setMetodoParcial(m)}
                  style={{
                    background: metodoParcial === m ? 'var(--moga-gradient)' : 'var(--moga-surface-2)',
                    color: metodoParcial === m ? 'white' : 'var(--moga-text-dim)',
                    fontSize: '0.8rem',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>

            <Field label="Monto de esta parte">
              <Input type="number" min={0.01} step="0.01" value={montoParte} onChange={(e) => setMontoParte(e.target.value)} />
            </Field>

            {metodoParcial === 'EFECTIVO' && (
              <div style={{ marginTop: '0.8rem' }}>
                <Field label="Monto recibido">
                  <Input type="number" min={0} step="0.01" value={recibidoParte} onChange={(e) => setRecibidoParte(e.target.value)} />
                </Field>
                <div style={{ color: 'var(--moga-text-dim)', marginTop: '0.5rem' }}>
                  Cambio: <b style={{ color: 'var(--moga-accent)' }}>${cambioParte.toFixed(2)}</b>
                </div>
              </div>
            )}

            {metodoParcial === 'MIXTO' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginTop: '0.8rem' }}>
                <Field label="Parte en efectivo">
                  <Input type="number" min={0} step="0.01" value={efectivoMixtoParte} onChange={(e) => setEfectivoMixtoParte(e.target.value)} />
                </Field>
                <Field label="Parte con tarjeta / transferencia">
                  <Input type="number" min={0} step="0.01" value={noEfectivoMixtoParte} onChange={(e) => setNoEfectivoMixtoParte(e.target.value)} />
                </Field>
              </div>
            )}

            {error && <div style={{ color: 'var(--moga-bad)', marginTop: '0.8rem', fontSize: '0.85rem' }}>{error}</div>}

            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.4rem' }}>
              <Button variant="secondary" style={{ flex: 1 }} onClick={onClose}>
                Cancelar
              </Button>
              <Button style={{ flex: 1 }} disabled={loading} onClick={cobrarParte}>
                {loading ? 'Cobrando…' : `Cobrar esta parte`}
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
