import { useEffect, useState } from 'react'
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

type Row = { uid: string; name?: string; email?: string; role: string; active?: boolean }

export default function TechniciansList() {
  const { profile } = useAuth()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      if (!profile?.tenantId) return
      const base = collection(db, 'tenants', profile.tenantId, 'users')
      const qs = await getDocs(query(base, where('role', 'in', ['tech','store','administrativo','tracker','admin','manager'])))
      const data = qs.docs.map(d => ({ uid: d.id, ...(d.data() as any) })) as Row[]
      // Orden simple: managers/admin arriba, luego tech
      const ordered = data.sort((a,b) => (a.role > b.role ? 1 : -1))
      setRows(ordered); setLoading(false)
    })()
  }, [profile?.tenantId])

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="text-sm text-gray-500">Personal del tenant</div>
        <div className="text-xs text-gray-600">Tenant: <b>{profile?.tenantId}</b></div>
      </div>

      {/* Nota: por política actual, creación de cuentas la hace el SuperAdmin */}
      <div className="card p-4 text-sm text-amber-700 bg-amber-50 border border-amber-200">
        La creación/alta de cuentas la realiza Soporte (SuperAdmin). Este módulo muestra el personal del tenant en solo lectura.
      </div>

      {loading && <div className="card p-6">Cargando…</div>}
      {!loading && rows.length === 0 && <div className="card p-6 text-gray-600">No hay personal registrado.</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {rows.map(u => (
          <div key={u.uid} className="card p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{u.name || u.email || u.uid}</div>
                <div className="text-xs text-gray-500">{u.email}</div>
              </div>
              <span className="px-2 py-1 rounded bg-gray-100 text-gray-700 text-xs">{u.role}</span>
            </div>
            <div className="text-xs text-gray-500 mt-2">UID: {u.uid}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
