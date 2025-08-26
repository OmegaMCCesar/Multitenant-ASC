import { useEffect, useState } from 'react'
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

export type Tech = { uid: string; name?: string; email?: string; role: 'tech' }

export function useTechs() {
  const { profile } = useAuth()
  const [techs, setTechs] = useState<Tech[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      if (!profile?.tenantId) return
      const base = collection(db, 'tenants', profile.tenantId, 'users')
      const qs = await getDocs(query(base, where('role', '==', 'tech')))
      const rows = qs.docs.map(d => ({ uid: d.id, ...(d.data() as any), role: 'tech' })) as Tech[]
      // orden alfabético por nombre/email
      rows.sort((a,b) => ( (a.name||a.email||'').localeCompare(b.name||b.email||'') ))
      setTechs(rows)
      setLoading(false)
    })()
  }, [profile?.tenantId])

  return { techs, loading }
}
