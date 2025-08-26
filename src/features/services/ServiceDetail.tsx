import { useEffect, useMemo, useState } from 'react'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'
import { Link, useParams } from 'react-router-dom'
import type { ServiceStatus } from './ServicesList'

interface ServiceFull {
  id: string
  customer: string
  address: string
  brand: string
  model: string
  assignedTechId: string
  status: ServiceStatus
  notes?: string
}

const next: Record<ServiceStatus, ServiceStatus> = {
  en_cola: 'iniciado',
  iniciado: 'en_proceso',
  en_proceso: 'terminado',
  terminado: 'terminado',
  cancelado: 'cancelado',
}

export default function ServiceDetail() {
  const { id } = useParams<{ id: string }>()
  const { profile, loading } = useAuth()
  const [svc, setSvc] = useState<ServiceFull | null>(null)
  const tenantId = profile?.tenantId

  // Ruta de regreso según rol
  const backHref = useMemo(() => {
    if (profile?.role === 'tech') return '/tech/services'
    if (profile?.role === 'admin' || profile?.role === 'manager' || profile?.role === 'administrativo' || profile?.role === 'tracker') {
      return '/admin/services'
    }
    return '/services'
  }, [profile?.role])

  useEffect(() => {
    // Evita construir refs si aún no tenemos tenant o id
    if (!tenantId || !id) return

    const ref = doc(db, 'tenants', tenantId, 'services', id)
    getDoc(ref).then((s) => {
      if (s.exists()) {
        setSvc({ id: s.id, ...(s.data() as any) })
      } else {
        setSvc(null)
      }
    })
  }, [tenantId, id])

  async function advance() {
    if (!tenantId || !svc || !profile?.uid) return
    // Solo el técnico asignado puede avanzar y si no está terminado/cancelado
    const canAdvanceNow =
      profile.role === 'tech' &&
      profile.uid === svc.assignedTechId &&
      svc.status !== 'terminado' &&
      svc.status !== 'cancelado'

    if (!canAdvanceNow) return

    const n = next[svc.status]
    const ref = doc(db, 'tenants', tenantId, 'services', svc.id)
    await updateDoc(ref, { status: n })
    setSvc({ ...svc, status: n })
  }

  if (loading || !tenantId || !id) {
    return <div className="card p-6">Cargando…</div>
  }

  if (!svc) {
    return (
      <div className="card p-6 space-y-3">
        <div className="font-semibold">Servicio no encontrado</div>
        <Link to={backHref} className="text-sky-600 underline">
          Volver
        </Link>
      </div>
    )
  }

  const canAdvance =
    profile?.role === 'tech' &&
    profile.uid === svc.assignedTechId &&
    svc.status !== 'terminado' &&
    svc.status !== 'cancelado'

    console.log(svc)

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Servicio {svc.brand}</h1>
        <Link to={backHref} className="text-sky-600 underline">
          Volver
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-sm text-gray-500">Cliente</div>
          <div className="font-medium">{svc.customer}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Dirección</div>
          <div className="font-medium">{svc.address}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Equipo</div>
          <div className="font-medium">
            {svc.brand} · {svc.model}
          </div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Estado</div>
         <span
  className={`inline-block px-2 py-1 rounded font-semibold ${
    svc.status === "en_cola"
      ? "bg-gray-300 text-black"     // gris claro → negro
      : svc.status === "iniciado"
      ? "bg-blue-600 text-white"     // azul fuerte → blanco
      : svc.status === "en_proceso"
      ? "bg-yellow-300 text-red-800" // amarillo claro → rojo oscuro (máximo contraste)
      : svc.status === "terminado"
      ? "bg-green-600 text-white"    // verde fuerte → blanco
      : svc.status === "cancelado"
      ? "bg-red-600 text-white"      // rojo fuerte → blanco
      : "bg-gray-100 text-black"     // default → negro
  }`}
>
  {svc.status}
</span>
        </div>
      </div>

      {canAdvance && (
        <button onClick={advance} className="px-3 py-2 rounded bg-sky-500 text-white cursor-pointer">
          Avanzar estado
        </button>
      )}
    </div>
  )
}
