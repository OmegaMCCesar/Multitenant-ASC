import { useAuth } from '../auth/useAuth'

export default function DashboardPage() {

    const { user, profile } = useAuth()
    console.log('[DBG] auth uid=', user?.uid, 'tenantId=', profile?.tenantId, 'role=', profile?.role)
  return (
    <div className="card p-6">
      <h1 className="text-xl font-semibold mb-2">Dashboard</h1>
      <p className="text-gray-600">Bienvenido. Usa el menú para navegar.</p>
      <div className="card p-6">
      Dashboard — Tenant: <b>{profile?.tenantId ?? '—'}</b> · Rol: <b>{profile?.role ?? (profile ? 'superadmin' : '—')}</b>
    </div>
    </div>
  )
}
