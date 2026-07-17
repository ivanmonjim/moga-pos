import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from './lib/auth';
import { PosLayout } from './components/PosLayout';
import { AdminLayout } from './components/AdminLayout';
import { LoginPage } from './pages/Login';
import { HomePage } from './pages/Home';
import { AbrirCajaPage } from './pages/AbrirCaja';
import { CerrarCajaPage } from './pages/CerrarCaja';
import { PosPage } from './pages/Pos';
import { MesasPage } from './pages/Mesas';
import { CocinaPage } from './pages/Cocina';
import { AdminHomePage } from './pages/admin/AdminHome';
import { AdminEstadisticasPage } from './pages/admin/AdminEstadisticas';
import { AdminCategoriasPage } from './pages/admin/AdminCategorias';
import { AdminProductosPage } from './pages/admin/AdminProductos';
import { AdminMesasPage } from './pages/admin/AdminMesas';
import { AdminUsuariosPage } from './pages/admin/AdminUsuarios';
import { AdminCajasPage } from './pages/admin/AdminCajas';
import { AdminVentasPage } from './pages/admin/AdminVentas';
import { AdminCajasHistorialPage } from './pages/admin/AdminCajasHistorial';

const queryClient = new QueryClient();

function RequireAuth({ children }: { children: JSX.Element }) {
  const { usuario, loading } = useSession();
  if (loading) return <div style={{ padding: '2rem', color: 'var(--moga-text-dim)' }}>Cargando…</div>;
  if (!usuario) return <Navigate to="/login" replace />;
  return children;
}

function RequireAdminAuth({ children }: { children: JSX.Element }) {
  const verified = sessionStorage.getItem('moga_admin_verified') === '1';
  if (!verified) return <Navigate to="/" replace />;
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
                  <HomePage />
                </RequireAuth>
              }
            />
            <Route
              path="/caja/abrir"
              element={
                <RequireAuth>
                  <AbrirCajaPage />
                </RequireAuth>
              }
            />
            <Route
              path="/caja/cerrar"
              element={
                <RequireAuth>
                  <CerrarCajaPage />
                </RequireAuth>
              }
            />
            <Route
              element={
                <RequireAuth>
                  <PosLayout />
                </RequireAuth>
              }
            >
              <Route path="/pos" element={<PosPage />} />
              <Route path="/mesas" element={<MesasPage />} />
              <Route path="/cocina" element={<CocinaPage />} />
              <Route
                path="/admin"
                element={
                  <RequireAdminAuth>
                    <AdminLayout />
                  </RequireAdminAuth>
                }
              >
                <Route index element={<AdminHomePage />} />
                <Route path="estadisticas" element={<AdminEstadisticasPage />} />
                <Route path="categorias" element={<AdminCategoriasPage />} />
                <Route path="productos" element={<AdminProductosPage />} />
                <Route path="mesas" element={<AdminMesasPage />} />
                <Route path="usuarios" element={<AdminUsuariosPage />} />
                <Route path="cajas" element={<AdminCajasPage />} />
                <Route path="ventas" element={<AdminVentasPage />} />
                <Route path="cajas-historial" element={<AdminCajasHistorialPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </SessionProvider>
    </QueryClientProvider>
  );
}
