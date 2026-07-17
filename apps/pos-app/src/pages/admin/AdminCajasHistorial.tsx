import { useQuery } from '@tanstack/react-query';
import { Card, ScrollX } from '@moga/ui';
import { api } from '../../lib/api';

interface TurnoCerrado {
  id: string;
  fondoInicial: string;
  efectivoEsperado: string | null;
  efectivoContado: string | null;
  diferencia: string | null;
  abiertoEn: string;
  cerradoEn: string | null;
  caja: { nombre: string };
  usuario: { nombre: string };
}

export function AdminCajasHistorialPage() {
  const { data } = useQuery({ queryKey: ['admin-cajas-historial'], queryFn: () => api.get<TurnoCerrado[]>('/app/caja/turnos/historial') });

  return (
    <div style={{ maxWidth: 900 }}>
      <h1 style={{ fontSize: '1.3rem', marginTop: 0 }}>Historial de cajas</h1>
      <Card style={{ padding: 0 }}>
       <ScrollX>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--moga-text-dim)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '0.7rem 1.1rem' }}>Cierre</th>
              <th>Caja</th>
              <th>Cajero</th>
              <th>Esperado</th>
              <th>Contado</th>
              <th style={{ textAlign: 'right', paddingRight: '1.1rem' }}>Diferencia</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((t) => {
              const diferencia = Number(t.diferencia ?? 0);
              return (
                <tr key={t.id} style={{ borderTop: '1px solid var(--moga-border)' }}>
                  <td style={{ padding: '0.6rem 1.1rem', color: 'var(--moga-text-faint)' }}>
                    {t.cerradoEn ? new Date(t.cerradoEn).toLocaleString('es-MX') : '—'}
                  </td>
                  <td>{t.caja.nombre}</td>
                  <td style={{ color: 'var(--moga-text-dim)' }}>{t.usuario.nombre}</td>
                  <td>${Number(t.efectivoEsperado ?? 0).toFixed(2)}</td>
                  <td>${Number(t.efectivoContado ?? 0).toFixed(2)}</td>
                  <td
                    style={{
                      textAlign: 'right',
                      paddingRight: '1.1rem',
                      fontWeight: 700,
                      color: diferencia === 0 ? 'var(--moga-good)' : diferencia > 0 ? 'var(--moga-good)' : 'var(--moga-bad)',
                    }}
                  >
                    {diferencia > 0 ? '+' : ''}${diferencia.toFixed(2)}
                  </td>
                </tr>
              );
            })}
            {data?.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: '1.2rem', color: 'var(--moga-text-dim)' }}>
                  Sin cierres registrados todavía.
                </td>
              </tr>
            )}
          </tbody>
        </table>
       </ScrollX>
      </Card>
    </div>
  );
}
