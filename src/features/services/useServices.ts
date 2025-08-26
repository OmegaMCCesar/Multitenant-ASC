import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../../services/firebase'
import type { Service, ServiceStatus } from '../../types/domain'
import { useAuth } from '../auth/useAuth'

interface Filters {
  status?: ServiceStatus
  dateFrom?: number
  dateTo?: number
  techId?: string
}

export function useServices(filters: Filters = {}) {
  const { profile, loading: authLoading } = useAuth()
  const tenantId = profile?.tenantId
  const [data, setData] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Espera a que haya tenantId antes de construir refs
    if (authLoading || !tenantId) return

    const base = collection(db, 'tenants', tenantId, 'services')
    const clauses: any[] = []

    if (filters.status)   clauses.push(where('status', '==', filters.status))
    if (filters.techId)   clauses.push(where('assignedTechId', '==', filters.techId))
    if (filters.dateFrom) clauses.push(where('scheduledAt', '>=', filters.dateFrom))
    if (filters.dateTo)   clauses.push(where('scheduledAt', '<=', filters.dateTo))

    // Nota: si usas >= / <= en scheduledAt, Firestore exige orderBy por ese mismo campo
    const q = query(base, ...clauses, orderBy('scheduledAt', 'asc'))

    const unsub = onSnapshot(q, snap => {
      const rows = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Service[]
      setData(rows)
      setLoading(false)
    })

    return () => unsub()
  }, [authLoading, tenantId, filters.status, filters.techId, filters.dateFrom, filters.dateTo])

  return { data, loading: authLoading || loading }
}
