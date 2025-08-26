import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './useAuth'
import { useSuperAdmin } from './useSuperAdmin'

export default function HomeRedirect() {
  const { user, profile, loading } = useAuth()
  const { isSA, loading: saLoading } = useSuperAdmin()
  const nav = useNavigate()

  useEffect(() => {
    if (loading || saLoading) return
    if (!user) { nav('/login', { replace: true }); return }

    if (isSA) { nav('/sa', { replace: true }); return }

    const role = profile?.role
    if (!role) { nav('/dashboard', { replace: true }); return }

    if (role === 'tech')        { nav('/tech/services',   { replace: true }); return }
    if (role === 'store')       { nav('/store/requests',  { replace: true }); return }
    if (role === 'admin' || role === 'manager') {
      nav('/admin/services', { replace: true }); return
    }
    if (role === 'administrativo' || role === 'tracker') {
      nav('/admin/services', { replace: true }); return
    }

    nav('/dashboard', { replace: true })
  }, [isSA, profile?.role, loading, saLoading, nav])

  return null
}
