import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import { useSuperAdmin } from './useSuperAdmin'

export default function SAOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const { isSA, loading: saLoading } = useSuperAdmin()
  const location = useLocation()

  // Espera a que terminen ambos loadings para no redirigir antes de tiempo
  if (loading || saLoading) return null
  console.log('[SAOnly] user?', !!user, 'isSA?', isSA)

  // Sin sesión -> al login (guardando a dónde iba)
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // Con sesión pero no es SA -> al dashboard
  if (!isSA) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
