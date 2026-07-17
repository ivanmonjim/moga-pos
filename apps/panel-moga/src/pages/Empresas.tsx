import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button, Card, EstadoEmpresaBadge, ScrollX } from '@moga/ui';
import { api } from '../lib/api';

interface EmpresaListItem {
  id: string;
  nombreComercial: string;
  estado: string;
  ciudad: string | null;
  sucursales: Array<{ id: string }>;
  suscripcion: { plan: { nombre: string } } | null;
}

export function EmpresasPage() {
  const { data, isLoading } = useQuery({ queryKey: ['empresas'], queryFn: () => api.get<EmpresaListItem[]>('/moga/empresas') });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.4rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem' }}>Empresas</h1>
        <Link to="/empresas/nueva">
          <Button>+ Agregar empresa</Button>
        </Link>
      </div>

      <Card style={{ padding: 0 }}>
       <ScrollX>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--moga-text-dim)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '0.9rem 1.2rem' }}>Empresa</th>
              <th>Plan</th>
              <th>Sucursales</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td style={{ padding: '1.2rem' }}>Cargando…</td>
              </tr>
            )}
            {data?.map((empresa) => (
              <tr key={empresa.id} style={{ borderTop: '1px solid var(--moga-border)' }}>
                <td style={{ padding: '0.9rem 1.2rem' }}>
                  <Link to={`/empresas/${empresa.id}`} style={{ textDecoration: 'none', color: 'var(--moga-text)', fontWeight: 600 }}>
                    {empresa.nombreComercial}
                  </Link>
                  <div style={{ color: 'var(--moga-text-faint)', fontSize: '0.8rem' }}>{empresa.ciudad ?? '—'}</div>
                </td>
                <td>{empresa.suscripcion?.plan.nombre ?? '—'}</td>
                <td>{empresa.sucursales.length}</td>
                <td>
                  <EstadoEmpresaBadge estado={empresa.estado} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
       </ScrollX>
      </Card>
    </div>
  );
}
