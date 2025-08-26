import { Outlet } from "react-router-dom";
import { useAuth } from "../../features/auth/useAuth";
import Sidebar from "./Sidebar";
import { useState } from "react";
import { Menu, X } from "lucide-react";

export default function AppShell() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      {/* Header */}
      <header className="border-b bg-white sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-6 lg:px-0 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Botón hamburguesa solo en móviles */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div className="font-semibold text-lg">ASC Multitenant</div>
          </div>

          {user && (
            <button
              onClick={logout}
              className="text-sky-600 underline hover:text-sky-800"
            >
              Salir
            </button>
          )}
        </div>
      </header>

      {/* Contenedor principal */}
      <div className="flex flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-6 lg:px-0">
        {/* Sidebar desktop */}
        <aside className="hidden md:block md:w-1/4 lg:w-1/5 bg-white p-4">
          <Sidebar />
        </aside>

        {/* Sidebar móvil */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex">
            {/* Overlay */}
            <div
              className="absolute inset-0 bg-black bg-opacity-40"
              onClick={() => setSidebarOpen(false)}
            />

            {/* Menú lateral */}
            <div
              className="relative w-64 bg-white h-full shadow-lg p-4 overflow-y-auto"
              onClick={(e) => {
                const target = e.target as HTMLElement;
                if (target.tagName === "A") setSidebarOpen(false);
              }}
            >
              <Sidebar />
            </div>
          </div>
        )}

        {/* Main */}
        <main className="flex-1 p-4 md:p-6 z-0 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
