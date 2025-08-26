import ServiceForm from './ServiceForm'
import ServicesList from './ServicesList'
import { useAuth } from '../auth/useAuth'

export default function TechServicesPage() { 
  const { profile, loading } = useAuth() // asumiendo que useAuth retorna loading

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-gray-500 animate-pulse">Cargando perfil...</div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-red-500">No se pudo cargar el perfil</div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 md:px-6 lg:px-0 py-4 md:py-6 space-y-6">
      {/* Info del técnico */}
      <div className="bg-white rounded-2xl shadow p-4 md:p-6 w-full">
        <div className="text-sm text-gray-500">Mis servicios — Técnico</div>
        <div className="text-xs md:text-sm text-gray-600 mt-1 break-words">
          Usuario: <b>{profile?.name ?? profile?.email}</b> · Tenant:{' '}
          <b>{profile?.tenantId}</b>
        </div>
      </div>

      {/* Lista de servicios */}
      <div className="bg-white rounded-2xl shadow p-4 md:p-6 w-full">
        <h2 className="font-semibold text-base md:text-lg mb-3">
          Servicios asignados a mí
        </h2>
        <ServicesList />
      </div>

      {/* Formulario */}
      <div className="bg-white rounded-2xl shadow p-4 md:p-6 w-full">
        <ServiceForm mode="tech" />
      </div>
    </div>
  )
}
