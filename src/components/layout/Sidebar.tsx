import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth'
import { useSuperAdmin } from '../../features/auth/useSuperAdmin'

function NavItem({ to, label }: { to: string; label: string }) {
  const { pathname } = useLocation()
  const active = pathname === to || pathname.startsWith(to + '/')
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`block px-3 py-2 rounded-lg hover:bg-gray-100 ${active ? 'bg-gray-100 font-medium' : ''}`}
    >
      {label}
    </Link>
  )
}

function hasAnyRole(role: string | undefined, allowed: readonly string[]) {
  return !!role && allowed.includes(role)
}

export default function Sidebar() {
  const { profile, loading } = useAuth()
  const { isSA, loading: saLoading } = useSuperAdmin()

  // Evita parpadeo mientras resuelven sesión y claims
  if (loading || saLoading) {
    return (
      <aside className="col-span-3">
        <div className="card p-4 space-y-3">
          <div className="h-4 w-40 bg-gray-100 rounded" />
          <div className="h-3 w-52 bg-gray-100 rounded" />
          <div className="h-3 w-64 bg-gray-100 rounded" />
        </div>
      </aside>
    )
  }

  const tenantLabel = profile?.tenantId ?? (isSA ? '— (SuperAdmin)' : '—')
  const userLabel = profile?.name ?? profile?.email ?? '—'
  const roleLabel =
    profile?.role ? `(${profile.role})` : (isSA ? '(superadmin)' : '')

  return (
    <aside className="col-span-3 space-y-4">
      <div className="card p-4 space-y-3">
        <div className="text-sm text-gray-500">ASC Multitenant</div>

        <div className="text-xs text-gray-600">
          Tenant: <b>{tenantLabel}</b>
        </div>
        <div className="text-xs text-gray-600">
          Usuario: <b>{userLabel}</b> {roleLabel}
        </div>

        {/* Siempre visible si hay sesión */}
        {profile && <NavItem to="/dashboard" label="Dashboard" />}

        {/* SuperAdmin */}
        {isSA && (
          <>
            <div className="pt-2 text-[11px] uppercase tracking-wide text-gray-500">SuperAdmin</div>
            <NavItem to="/sa" label="Panel SA" />
            <NavItem to="/sa-test" label="SA Test" />
          </>
        )}

        {/* Admin / Manager */}
        {hasAnyRole(profile?.role, ['admin', 'manager'] as const) && (
          <>
            <div className="pt-2 text-[11px] uppercase tracking-wide text-gray-500">Administración</div>
            <NavItem to="/admin/services" label="Servicios (Admin)" />
            <NavItem to="/technicians" label="Técnicos" />
            {/* Altas de cuentas las hace el SuperAdmin, ocultamos crear técnico */}
            <NavItem to="/settings" label="Configuración" />
          </>
        )}

        {/* Administrativo / Tracker */}
        {hasAnyRole(profile?.role, ['administrativo', 'tracker'] as const) && (
          <>
            <div className="pt-2 text-[11px] uppercase tracking-wide text-gray-500">Operación</div>
            <NavItem to="/admin/services" label="Servicios" />
          </>
        )}

        {/* Técnico */}
        {hasAnyRole(profile?.role, ['tech'] as const) && (
          <>
            <div className="pt-2 text-[11px] uppercase tracking-wide text-gray-500">Técnico</div>
            <NavItem to="/tech/services" label="Mis servicios" />
          </>
        )}

        {/* Almacén */}
        {hasAnyRole(profile?.role, ['store'] as const) && (
          <>
            <div className="pt-2 text-[11px] uppercase tracking-wide text-gray-500">Almacén</div>
            <NavItem to="/store/requests" label="Solicitudes de refacción" />
            <NavItem to="/store/inventory" label="Inventario" />
          </>
        )}

        {/* Sin rol/tenant aún (cuenta recién creada sin perfil) */}
        {!isSA && !profile?.role && (
          <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
            Esta cuenta está pendiente de aprovisionamiento. Contacta a soporte para asignar un rol.
          </div>
        )}
      </div>
    </aside>
  )
}
