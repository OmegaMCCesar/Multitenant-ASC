import ServiceForm from './ServiceForm'
import ServicesList from './ServicesList'
import { useAuth } from '../auth/useAuth'

export default function TechServicesPage() {
  const { profile } = useAuth()
  return (
    <div className="space-y-6">
      <div className="card p-4">
        <div className="text-sm text-gray-500">Mis servicios — Técnico</div>
        <div className="text-xs text-gray-600">
          Usuario: <b>{profile?.name ?? profile?.email}</b> · Tenant: <b>{profile?.tenantId}</b>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold">Servicios asignados a mí</h2>
        <ServicesList />
      </div>

      {/* El form en modo 'tech' fuerza assignedTechId = uid */}
      <ServiceForm mode="tech" />

    </div>
  )
}
