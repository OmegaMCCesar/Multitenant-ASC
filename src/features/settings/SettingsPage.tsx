import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

type Limits = { [k: string]: number }

export default function SettingsPage() {
  const { profile } = useAuth()
  const [name, setName] = useState<string>('')        // sólo mostrar
  const [plan, setPlan] = useState<string>('')        // sólo mostrar
  const [limits, setLimits] = useState<Limits>({})    // sólo mostrar
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      if (!profile?.tenantId) return
      const snap = await getDoc(doc(db, 'tenants', profile.tenantId))
      if (snap.exists()) {
        const t = snap.data() as any
        setName(t.name || profile.tenantId)
        setPlan(t.plan || 'basic')
        setLimits(t.limits || {})
      }
      setLoading(false)
    })()
  }, [profile?.tenantId])

  if (loading) return <div className="card p-6">Cargando…</div>

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="text-sm text-gray-500">Configuración del ASC</div>
        <div className="text-xs text-gray-600">Tenant: <b>{profile?.tenantId}</b></div>
      </div>

      <div className="card p-6 space-y-3">
        <div>
          <div className="text-sm text-gray-500">Nombre</div>
          <div className="font-medium">{name}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Plan</div>
          <div className="font-medium">{plan}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Límites por rol</div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {Object.entries(limits).map(([k,v]) => (
              <div key={k} className="px-3 py-2 rounded bg-gray-100 flex items-center justify-between">
                <span className="text-sm">{k}</span>
                <span className="text-sm font-medium">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="text-xs text-gray-500">
          La modificación de plan/límites la realiza Soporte (SuperAdmin).
        </div>
      </div>
    </div>
  )
}
