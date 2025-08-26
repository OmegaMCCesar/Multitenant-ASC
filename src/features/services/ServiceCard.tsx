import { Link } from 'react-router-dom'
import type { ServiceStatus } from './ServicesList'

export type ServiceRow = {
  id: string
  customer: string
  address: string
  brand: string
  model: string
  status: ServiceStatus
  assignedTechId: string
  assignedTechName?: string
}

const statusStyles: Record<
  ServiceStatus | "default",
  { badge: string; border: string }
> = {
  en_cola: {
    badge: "bg-gray-300 text-black",
    border: "border-2 border-gray-400",
  },
  iniciado: {
    badge: "bg-blue-600 text-white",
    border: "border-2 border-blue-600",
  },
  en_proceso: {
    badge: "bg-yellow-300 text-red-800",
    border: "border-2 border-yellow-400",
  },
  terminado: {
    badge: "bg-green-600 text-white",
    border: "border-2 border-green-600",
  },
  cancelado: {
    badge: "bg-red-600 text-white",
    border: "border-2 border-red-600",
  },
  default: {
    badge: "bg-gray-100 text-black",
    border: "border-2 border-gray-300",
  },
}

export default function ServiceCard({ s }: { s: ServiceRow }) {
  const style = statusStyles[s.status] || statusStyles.default

  return (
    <Link
      to={`/services/${s.id}`}
      className={`block rounded-lg bg-white hover:shadow-sm transition ${style.border}`}
    >
      <div className="p-3">
        <div className="text-xs text-gray-500">
          {s.brand} · {s.model}
        </div>
        <div className="text-sm font-medium">{s.customer}</div>
        <div className="text-xs text-gray-500 truncate">{s.address}</div>
        <div
          className={`mt-1 inline-block text-[11px] px-2 py-0.5 rounded font-semibold ${style.badge}`}
        >
          {s.status}
        </div>
      </div>
    </Link>
  )
}

