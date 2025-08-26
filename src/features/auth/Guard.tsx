import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import { useSuperAdmin } from './useSuperAdmin'

type Role = 'manager' | 'admin' | 'administrativo' | 'tracker' | 'tech' | 'store'

/**
 * Protege rutas por rol dentro del tenant.
 * Para SuperAdmin usa <SAOnly> (ya te lo pasé) o incluye "superadmin" en allow si quieres permitirlo aquí.
 */
export default function Guard({
  allow,
  children,
  allowSuperAdmin = false,
}: {
  allow: Role[]
  children: React.ReactNode
  allowSuperAdmin?: boolean
}) {
  const { user, profile, loading } = useAuth()
  const { isSA, loading: saLoading } = useSuperAdmin()
  const location = useLocation()

  if (loading || saLoading) return null // o un spinner

  // No logueado -> al login
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // SuperAdmin: opcionalmente permitir
  if (isSA && allowSuperAdmin) {
    return <>{children}</>
  }

  // Debe tener perfil con rol y tenant
  const role = profile?.role
  const tenantId = profile?.tenantId
  if (!role || !tenantId) {
    // No pertenece a un tenant o no tiene rol válido
    return <Navigate to="/dashboard" replace />
  }

  // Check de rol permitido
  if (!allow.includes(role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
