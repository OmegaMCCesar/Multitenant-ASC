import { useEffect, useMemo, useState } from 'react'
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
import { useTechs } from '../technicians/useTechs'
import ServiceCard, { type ServiceRow } from './ServiceCard'
import ServiceForm from './ServiceForm'

type Role = 'admin'|'manager'|'administrativo'|'tracker'|'tech'|'store'

const PALETTES = [
  { ring: 'ring-sky-300',    head: 'bg-sky-50',    dot: 'bg-sky-400'    },
  { ring: 'ring-violet-300', head: 'bg-violet-50', dot: 'bg-violet-400' },
  { ring: 'ring-emerald-300',head: 'bg-emerald-50',dot: 'bg-emerald-400'},
  { ring: 'ring-amber-300',  head: 'bg-amber-50',  dot: 'bg-amber-400'  },
  { ring: 'ring-rose-300',   head: 'bg-rose-50',   dot: 'bg-rose-400'   },
  { ring: 'ring-cyan-300',   head: 'bg-cyan-50',   dot: 'bg-cyan-400'   },
]

// ===== Helpers de fecha (LOCAL, sin desfase) =====
function parseLocalYMD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0) // 00:00 LOCAL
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

export default function AdminServicesPage() {
  const { profile } = useAuth()
  const tenantId = profile?.tenantId
  const role = profile?.role as Role | undefined

  const { techs } = useTechs()
  const [rows, setRows] = useState<ServiceRow[]>([])
  const [selectedDay, setSelectedDay] = useState<string>('')

  // Suscripción en tiempo real con consulta dinámica por rango
  useEffect(() => {
    if (!tenantId) return
    const base = collection(db, 'tenants', tenantId, 'services')

    let q: Query
    if (selectedDay) {
      const day = parseLocalYMD(selectedDay)
      const from = Timestamp.fromDate(startOfDayLocal(day))
      const to   = Timestamp.fromDate(endOfDayLocal(day))

      // Rango por createdAt + orderBy en el mismo campo (recomendado por Firestore)
      q = query(
        base,
        where('createdAt', '>=', from),
        where('createdAt', '<=', to),
        orderBy('createdAt', 'desc'),
      )
    } else {
      q = query(base, orderBy('createdAt', 'desc'))
    }

    const unsub = onSnapshot(q, snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as ServiceRow[]
      setRows(data)
    })
    return unsub
  }, [tenantId, selectedDay])

  // Agrupar por técnico
  const grouped = useMemo(() => {
    const map = new Map<string, { techName: string; items: ServiceRow[] }>()
    // columnas vacías para todos los techs
    for (const t of techs) {
      const name = t.name || t.email || t.uid
      map.set(t.uid, { techName: name, items: [] })
    }
    for (const s of rows) {
      const key = (s as any).assignedTechId || 'sin-tech'
      if (!map.has(key)) {
        const fallback = (s as any).assignedTechName || key || 'Sin técnico'
        map.set(key, { techName: fallback, items: [] })
      }
      map.get(key)!.items.push(s)
    }
    return Array.from(map.entries()).map(([techId, data]) => ({ techId, ...data }))
  }, [techs, rows])

  const canCreate = role === 'admin' || role === 'manager'

  // Atajos de fecha
  const setHoy = () => setSelectedDay(fmtYMD(new Date()))
  const setAyer = () => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    setSelectedDay(fmtYMD(d))
  }
  const limpiar = () => setSelectedDay('')

  return (
    <div className="space-y-6">
      {/* encabezado */}
      <div className="card p-4 space-y-2">
        <div className="text-sm text-gray-500">Servicios del ASC</div>
        <div className="text-xs text-gray-600">
          Tenant: <b>{tenantId}</b> · Usuario: <b>{profile?.name || profile?.email}</b> ({role})
        </div>

        {/* Filtro por fecha (día) */}
        <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-center">
          <label className="text-xs text-gray-600 md:w-40">Filtrar por día (createdAt):</label>
          <input
            type="date"
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="w-full md:w-56 rounded-lg border px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button onClick={setHoy} className="text-xs px-3 py-1.5 rounded-lg border hover:bg-gray-50">Hoy</button>
            <button onClick={setAyer} className="text-xs px-3 py-1.5 rounded-lg border hover:bg-gray-50">Ayer</button>
            <button onClick={limpiar} className="text-xs px-3 py-1.5 rounded-lg border hover:bg-gray-50">Quitar filtro</button>
          </div>
          <div className="text-xs text-gray-500">
            {selectedDay ? `Mostrando servicios del ${selectedDay}` : 'Mostrando todos los servicios'}
          </div>
        </div>
      </div>

      {/* tablero por técnico */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {grouped.map((col, idx) => {
          const theme = PALETTES[idx % PALETTES.length]
          return (
            <section key={col.techId} className={`rounded-xl border bg-white ring-1 ${theme.ring}`}>
              <header className={`px-4 py-3 rounded-t-xl border-b ${theme.head}`}>
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
                  <h3 className="font-medium truncate">{col.techName}</h3>
                </div>
                <div className="text-xs text-gray-500 mt-0.5">Servicios: {col.items.length}</div>
              </header>
              <div className="p-3 space-y-2">
                {col.items.length === 0 && (
                  <div className="text-xs text-gray-500 p-3 rounded bg-gray-50 border">Sin servicios.</div>
                )}
                {col.items.map(s => <ServiceCard key={s.id} s={s} />)}
              </div>
            </section>
          )
        })}
      </div>

      {/* formulario de creación (solo admin/manager) */}
      {canCreate && (
        <div>
          <ServiceForm mode="admin" />
        </div>
      )}

      {/* info para administrativo/tracker */}
      {!canCreate && (
        <div className="text-xs text-gray-500">
          Vista de solo lectura. Contacta a un administrador para crear/asignar nuevos servicios.
        </div>
      )}
    </div>
  )
}
