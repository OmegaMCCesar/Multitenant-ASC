import { useEffect, useState, useMemo } from 'react'
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
  Timestamp,
  Query,
} from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'
import { Link } from 'react-router-dom'

export type ServiceStatus =
  | 'en_cola'
  | 'iniciado'
  | 'en_proceso'
  | 'terminado'
  | 'cancelado'

interface Service {
  id: string
  customer: string
  address: string
  brand: string
  model: string
  assignedTechId: string
  status: ServiceStatus
  createdAt?: any
}

// 🎨 Mapa de estilos por estado
const statusStyles: Record<
  ServiceStatus | 'default',
  { badge: string; border: string }
> = {
  en_cola:    { badge: 'bg-gray-300 text-black',   border: 'border-2 border-gray-400'  },
  iniciado:   { badge: 'bg-blue-600 text-white',   border: 'border-2 border-blue-600'  },
  en_proceso: { badge: 'bg-yellow-300 text-red-800', border: 'border-2 border-yellow-400' },
  terminado:  { badge: 'bg-green-600 text-white',  border: 'border-2 border-green-600' },
  cancelado:  { badge: 'bg-red-600 text-white',    border: 'border-2 border-red-600'   },
  default:    { badge: 'bg-gray-100 text-black',   border: 'border-2 border-gray-300'  },
}

// ===== Helpers de fecha =====
function parseLocalYMD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0)
}
function startOfDayLocal(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}
function endOfDayLocal(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}
function fmtYMD(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export default function ServicesList() {
  const { profile, loading } = useAuth()
  const [rows, setRows] = useState<Service[]>([])
  const [selectedDay, setSelectedDay] = useState<string>('')

  useEffect(() => {
    if (!profile?.tenantId) return

    const base = collection(db, 'tenants', profile.tenantId, 'services')
    const isTech = profile.role === 'tech'

    let q: Query
    if (selectedDay) {
      const day = parseLocalYMD(selectedDay)
      const from = Timestamp.fromDate(startOfDayLocal(day))
      const to   = Timestamp.fromDate(endOfDayLocal(day))
      q = isTech
        ? query(
            base,
            where('assignedTechId', '==', profile.uid!),
            where('createdAt', '>=', from),
            where('createdAt', '<=', to),
            orderBy('createdAt', 'desc'),
          )
        : query(
            base,
            where('createdAt', '>=', from),
            where('createdAt', '<=', to),
            orderBy('createdAt', 'desc'),
          )
    } else {
      q = isTech
        ? query(
            base,
            where('assignedTechId', '==', profile.uid!),
            orderBy('createdAt', 'desc'),
          )
        : query(base, orderBy('createdAt', 'desc'))
    }

    const unsub = onSnapshot(q, snap => {
      const data = snap.docs.map(
        d => ({ id: d.id, ...(d.data() as any) }) as Service,
      )
      setRows(data)
    })
    return () => unsub()
  }, [profile?.tenantId, profile?.role, profile?.uid, selectedDay])

  const headerText = useMemo(
    () =>
      selectedDay
        ? `Mostrando servicios del ${selectedDay}`
        : 'Mostrando todos los servicios',
    [selectedDay],
  )

  const setHoy = () => setSelectedDay(fmtYMD(new Date()))
  const setAyer = () => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    setSelectedDay(fmtYMD(d))
  }
  const limpiar = () => setSelectedDay('')

  if (loading || !profile?.tenantId) return null

  return (
    <div className="space-y-4 max-w-5xl mx-auto p-3 md:p-6">
      {/* Filtro por fecha */}
      <div className="rounded-lg border bg-white p-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="text-sm text-gray-700">{headerText}</div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-gray-600">Filtrar por día:</label>
          <input
            type="date"
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="w-full md:w-44 rounded-lg border px-3 py-1.5 text-sm"
          />
          <button onClick={setHoy} className="w-full md:w-auto text-xs px-3 py-1.5 rounded-lg border hover:bg-gray-50">
            Hoy
          </button>
          <button onClick={setAyer} className="w-full md:w-auto text-xs px-3 py-1.5 rounded-lg border hover:bg-gray-50">
            Ayer
          </button>
          <button onClick={limpiar} className="w-full md:w-auto text-xs px-3 py-1.5 rounded-lg border hover:bg-gray-50">
            Quitar
          </button>
        </div>
      </div>

      {/* Lista */}
      {rows.map(s => {
        const style = statusStyles[s.status] || statusStyles.default
        return (
          <Link
            key={s.id}
            to={`/services/${s.id}`}
            className={`block rounded-lg bg-white p-4 hover:shadow-sm transition ${style.border}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-sm md:text-base text-gray-500">
                  {s.brand} · {s.model}
                </div>
                <div className="font-medium text-sm md:text-base">
                  {s.customer} — {s.address}
                </div>
              </div>
              <span className={`px-2 py-1 rounded font-semibold text-xs md:text-sm self-start sm:self-auto ${style.badge}`}>
                {s.status}
              </span>
            </div>
          </Link>
        )
      })}

      {rows.length === 0 && (
        <div className="rounded-lg border-2 border-gray-300 p-6 text-gray-600 bg-white text-center">
          No hay servicios.
        </div>
      )}
    </div>
  )
}
