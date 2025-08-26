import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

export type PartRequest = {
  id: string
  serviceId: string
  partCode: string
  description?: string
  qty: number
  requestedBy: { uid: string; name?: string; role?: string }
  status: 'solicitado' | 'entregado' | 'usado' | 'devuelto'
  createdAt?: any
  updatedAt?: any
}

export function useServiceParts(serviceId: string | undefined) {
  const { profile } = useAuth()
  const [rows, setRows] = useState<PartRequest[]>([])
  const tenantId = profile?.tenantId
  const uid = profile?.uid
  const role = profile?.role
  const isStore = role === 'store'
  const isTech = role === 'tech'

  // Suscripción a las solicitudes de refacción del servicio
  useEffect(() => {
    if (!tenantId || !serviceId) return
    const col = collection(db, 'tenants', tenantId, 'services', serviceId, 'parts')
    const q = query(col, orderBy('createdAt', 'desc'))
    return onSnapshot(q, snap => {
      setRows(
        snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as PartRequest[]
      )
    })
  }, [tenantId, serviceId])

  // Crear solicitud (técnico)
  async function requestPart(input: { partCode: string; description?: string; qty?: number }) {
    if (!tenantId || !serviceId || !uid) throw new Error('Sesión o servicio no disponible')
    const qty = Math.max(1, Number(input.qty ?? 1))
    const col = collection(db, 'tenants', tenantId, 'services', serviceId, 'parts')
    await addDoc(col, {
      serviceId,
      partCode: input.partCode.trim(),
      description: input.description?.trim() || null,
      qty,
      status: 'solicitado',
      requestedBy: { uid, name: profile?.name, role },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  // Marcar como entregado (almacén)
  async function markDelivered(partId: string) {
    if (!tenantId || !serviceId) throw new Error('Sesión o servicio no disponible')
    if (!isStore) throw new Error('Solo almacén puede marcar entregado')
    const ref = doc(db, 'tenants', tenantId, 'services', serviceId, 'parts', partId)
    await updateDoc(ref, { status: 'entregado', updatedAt: serverTimestamp() })
  }

  // Marcar como usado (técnico)
  async function markUsed(partId: string) {
    if (!tenantId || !serviceId) throw new Error('Sesión o servicio no disponible')
    if (!isTech) throw new Error('Solo técnico puede marcar usado')
    const ref = doc(db, 'tenants', tenantId, 'services', serviceId, 'parts', partId)
    await updateDoc(ref, { status: 'usado', updatedAt: serverTimestamp() })
  }

  // Marcar como devuelto (almacén)
  async function markReturned(partId: string) {
    if (!tenantId || !serviceId) throw new Error('Sesión o servicio no disponible')
    if (!isStore) throw new Error('Solo almacén puede marcar devuelto')
    const ref = doc(db, 'tenants', tenantId, 'services', serviceId, 'parts', partId)
    await updateDoc(ref, { status: 'devuelto', updatedAt: serverTimestamp() })
  }

  // Helpers útiles para UI
  const byStatus = useMemo(() => {
    const g: Record<string, PartRequest[]> = { solicitado: [], entregado: [], usado: [], devuelto: [] }
    for (const r of rows) (g[r.status] ?? (g[r.status] = [])).push(r)
    return g
  }, [rows])

  return {
    rows,
    byStatus,
    requestPart,
    markDelivered,
    markUsed,
    markReturned,
    loading: !tenantId || !serviceId,
    role,
  }
}
