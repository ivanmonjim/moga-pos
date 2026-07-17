import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from './lib/auth';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';
import { EmpresasPage } from './pages/Empresas';
import { EmpresaNuevaPage } from './pages/EmpresaNueva';
import { EmpresaDetallePage } from './pages/EmpresaDetalle';
import { PlanesPage } from './pages/Planes';
import { AuditoriaPage } from './pages/Auditoria';
import { SoportePage } from './pages/Soporte';

const queryClient = new QueryClient();

function RequireAuth({ children }: { children: JSX.Element }) {
  const { usuario, loading } = useSession();
  if (loading) return <div style={{ padding: '2rem', color: 'var(--moga-text-dim)' }}>Cargando…</div>;
  if (!usuario) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="empresas" element={<EmpresasPage />} />
              <Route path="empresas/nueva" element={<EmpresaNuevaPage />} />
              <Route path="empresas/:id" element={<EmpresaDetallePage />} />
              <Route path="planes" element={<PlanesPage />} />
              <Route path="auditoria" element={<AuditoriaPage />} />
              <Route path="soporte/:empresaId" element={<SoportePage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SessionProvider>
    </QueryClientProvider>
  );
}
