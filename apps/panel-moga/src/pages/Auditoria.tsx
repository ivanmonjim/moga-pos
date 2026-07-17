import { useQuery } from '@tanstack/react-query';
import { Card, ScrollX } from '@moga/ui';
import { api } from '../lib/api';

interface AuditoriaEntry {
  id: string;
  accion: string;
  entidad: string;
  entidadId: string | null;
  motivo: string | null;
  createdAt: string;
  empresa: { nombreComercial: string } | null;
}

export function AuditoriaPage() {
  const { data } = useQuery({ queryKey: ['auditoria'], queryFn: () => api.get<AuditoriaEntry[]>('/moga/auditoria') });

  return (
    <div>
      <h1 style={{ fontSize: '1.4rem', marginTop: 0 }}>Auditoría de plataforma</h1>
      <Card style={{ padding: 0 }}>
       <ScrollX>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--moga-text-dim)', fontSize: '0.72rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '0.8rem 1.2rem' }}>Fecha</th>
              <th>Acción</th>
              <th>Entidad</th>
              <th>Empresa</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((e) => (
              <tr key={e.id} style={{ borderTop: '1px solid var(--moga-border)' }}>
                <td style={{ padding: '0.6rem 1.2rem', color: 'var(--moga-text-faint)', whiteSpace: 'nowrap' }}>
                  {new Date(e.createdAt).toLocaleString('es-MX')}
                </td>
                <td className="mono" style={{ fontFamily: 'var(--moga-font-mono)' }}>{e.accion}</td>
                <td style={{ color: 'var(--moga-text-dim)' }}>{e.entidad}</td>
                <td>{e.empresa?.nombreComercial ?? '—'}</td>
                <td style={{ color: 'var(--moga-text-dim)' }}>{e.motivo ?? '—'}</td>
              </tr>
            ))}
            {data?.length === 0 && (
              <tr>
                <td colSpan={5} style={{ padding: '1.2rem', color: 'var(--moga-text-dim)' }}>
                  Sin registros todavía.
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
