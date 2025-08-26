import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

type Row = { id: string; type: string; sku: string; name: string; qty: number; serviceId?: string; createdAt?: any; techId?: string }

export default function MovesList() {
  const { profile } = useAuth()
  const [rows, setRows] = useState<Row[]>([])

  useEffect(() => {
    if (!profile?.tenantId) return
    const base = collection(db, 'tenants', profile.tenantId, 'requests') // colección "requests" del tenant
    const q = query(base, orderBy('createdAt', 'desc'))
    return onSnapshot(q, snap => {
      setRows(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
    })
  }, [profile?.tenantId])

  return (
    <div className="space-y-3">
      <div className="card p-4">
        <div className="text-sm text-gray-500">Solicitudes a almacén</div>
        <div className="text-xs text-gray-600">Tenant: <b>{profile?.tenantId}</b></div>
      </div>

      {rows.length === 0 && <div className="card p-6 text-gray-600">Sin solicitudes.</div>}

      <div className="space-y-2">
        {rows.map(r => (
          <div key={r.id} className="card p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{r.name} — {r.sku}</div>
                <div className="text-xs text-gray-500">Cant: {r.qty} · Servicio: {r.serviceId ?? '—'}</div>
              </div>
              <span className="text-xs px-2 py-1 rounded bg-gray-100">{r.type || 'request'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
