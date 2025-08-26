import { useSession, type Role } from '../../state/store'

const roles: Role[] = ['owner', 'manager', 'admin', 'tech', 'store']

export default function RoleSwitcher() {
  const { role, setRole, uid, setUid } = useSession()

  return (
    <div className="text-sm space-y-2">
      <div className="text-gray-500">Sesión simulada</div>
      <div className="flex items-center gap-2">
        <label className="text-gray-600">Rol:</label>
        <select
          className="border rounded px-2 py-1"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
        >
          {roles.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <label className="text-gray-600">UID:</label>
        <input
          className="border rounded px-2 py-1"
          value={uid}
          onChange={(e) => setUid(e.target.value)}
        />
      </div>
    </div>
  )
}
