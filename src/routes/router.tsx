import { createBrowserRouter, Navigate } from 'react-router-dom'
import AppShell from '../components/layout/AppShell'

import LoginPage from '../features/auth/LoginPage'
import HomeRedirect from '../features/auth/HomeRedirect'
import SAOnly from '../features/auth/SAOnly'
import Guard from '../features/auth/Guard'

import DashboardPage from '../features/dashboard/DashboardPage'

import SuperAdminPanel from '../features/superadmin/SuperAdminPanel'
import SATest from '../features/superadmin/SATest'

import AdminServicesPage from '../features/services/AdminServicesPage'
import TechServicesPage from '../features/services/TechServicesPage'
import ServiceDetail from '../features/services/ServiceDetail'
import { RequireAuth} from '../features/auth/RequireAuth'

// Placeholders opcionales para evitar 404 del menú
const TechniciansList = () => <div className="card p-6">Técnicos (placeholder)</div>
const TechnicianForm = () => <div className="card p-6">Nuevo técnico (placeholder)</div>
const SettingsPage = () => <div className="card p-6">Configuración (placeholder)</div>
const StoreRequests = () => <div className="card p-6">Solicitudes almacén (placeholder)</div>
const StoreInventory = () => <div className="card p-6">Inventario (placeholder)</div>

const router = createBrowserRouter([
  // Rutas públicas (fuera del layout)
  { path: '/login', element: <LoginPage /> },

  // Todo lo que vive dentro del layout con <Outlet />
  {
    path: '/',
    element: (<RequireAuth><AppShell /></RequireAuth>),
    children: [
      // Home → redirige según rol
      { index: true, element: <HomeRedirect /> },

      // Común
      { path: 'dashboard', element: <DashboardPage /> },

      // SuperAdmin
      { path: 'sa', element: <SAOnly><SuperAdminPanel /></SAOnly> },
      { path: 'sa-test', element: <SAOnly><SATest /></SAOnly> },

      // Admin / Manager
      {
        path: 'admin/services',
        element: (
          <Guard allow={['admin','manager','administrativo','tracker']} allowSuperAdmin>
            <AdminServicesPage />
          </Guard>
        ),
      },

      // Técnico
      {
        path: 'tech/services',
        element: (
          <Guard allow={['tech']} allowSuperAdmin>
            <TechServicesPage />
          </Guard>
        ),
      },

      // Detalle de servicio (lo pueden abrir varios roles)
      { path: 'services/:id', element: <ServiceDetail /> },

      // Menú restantes (placeholders para que no 404)
      {
        path: 'technicians',
        element: (
          <Guard allow={['admin','manager']} allowSuperAdmin>
            <TechniciansList />
          </Guard>
        ),
      },
      {
        path: 'technicians/new',
        element: (
          <Guard allow={['admin','manager']} allowSuperAdmin>
            <TechnicianForm />
          </Guard>
        ),
      },
      {
        path: 'settings',
        element: (
          <Guard allow={['admin','manager']} allowSuperAdmin>
            <SettingsPage />
          </Guard>
        ),
      },
      {
        path: 'store/requests',
        element: (
          <Guard allow={['store']} allowSuperAdmin>
            <StoreRequests />
          </Guard>
        ),
      },
      {
        path: 'store/inventory',
        element: (
          <Guard allow={['store']} allowSuperAdmin>
            <StoreInventory />
          </Guard>
        ),
      },

      // Catch-all dentro del layout
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },

  // Catch-all global
  { path: '*', element: <Navigate to="/" replace /> },
])

export default router
