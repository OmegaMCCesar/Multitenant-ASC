import { create } from 'zustand'

export type Role = 'owner'|'manager'|'admin'|'tech'|'store'

interface SessionState {
  tenantId: string
  uid: string
  role: Role
  setRole: (r: Role) => void
  setUid: (uid: string) => void
}

export const useSession = create<SessionState>((set) => ({
  // Simulamos un usuario por defecto (owner del tenant ABC)
  tenantId: 'tenant-ABC',
  uid: 'user-owner-001',
  role: 'owner',
  setRole: (role) => set({ role }),
  setUid: (uid) => set({ uid }),
}))
