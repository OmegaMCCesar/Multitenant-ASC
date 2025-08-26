import { Outlet } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth'
import Sidebar from './Sidebar'

export default function AppShell() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <div className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="font-semibold">ASC Multitenant</div>
          {user && (
            <button onClick={logout} className="text-sky-600 underline">Salir</button>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-12 gap-6 p-6">
        <Sidebar />
        <main className="col-span-9">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
