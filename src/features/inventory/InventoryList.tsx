import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

type Item = { id: string; sku: string; name: string; qty: number; updatedAt?: any }

export default function InventoryList() {
  const { profile } = useAuth()
  const [rows, setRows] = useState<Item[]>([])

  useEffect(() => {
    if (!profile?.tenantId) return
    const base = collection(db, 'tenants', profile.tenantId, 'inventory')
    const q = query(base, orderBy('sku', 'asc'))
    return onSnapshot(q, snap => {
      setRows(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
    })
  }, [profile?.tenantId])

  return (
    <div className="space-y-3">
      <div className="card p-4">
        <div className="text-sm text-gray-500">Inventario</div>
        <div className="text-xs text-gray-600">Tenant: <b>{profile?.tenantId}</b></div>
      </div>

      {rows.length === 0 && <div className="card p-6 text-gray-600">Sin inventario.</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {rows.map(r => (
          <div key={r.id} className="card p-4 flex items-center justify-between">
            <div>
              <div className="font-medium">{r.name}</div>
              <div className="text-xs text-gray-500">SKU: {r.sku}</div>
            </div>
            <div className="px-3 py-1 rounded bg-gray-100">{r.qty ?? 0}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
