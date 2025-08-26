import { httpsCallable } from 'firebase/functions'
import { functions } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

export default function SATest() {
  const { user } = useAuth()

  async function createTenant() {
    const fn = httpsCallable(functions, 'saCreateTenant')
    const res = await fn({
      tenantId: 'reparaciones-rl',
      name: 'Reparaciones RL',
      plan: 'pro',
      limits: { manager:1, admin:2, administrativo:5, tracker:5, tech:10, store:2 }
    })
    alert('Tenant OK: ' + JSON.stringify(res.data))
  }

  async function createTech() {
    const fn = httpsCallable(functions, 'saCreateUser')
    const res = await fn({
      tenantId: 'reparaciones-rl',
      role: 'tech',
      name: 'Juan Demo',
      email: 'juan.demo@reparacionesrl.com',
      password: 'Temporal#123',
      brands: ['Samsung','Mabe'],
      products: ['Lavadora','Refrigerador']
    })
    alert('User OK: ' + JSON.stringify(res.data))
  }

  async function setPlan() {
    const fn = httpsCallable(functions, 'saSetTenantPlan')
    const res = await fn({
      tenantId: 'reparaciones-rl',
      plan: 'pro',
      limits: { manager:1, admin:2, administrativo:5, tracker:5, tech:15, store:3 }
    })
    alert('Plan OK: ' + JSON.stringify(res.data))
  }

  if (!user) return <div className="card p-6">Inicia sesión primero.</div>

  return (
    <div className="card p-6 space-y-3">
      <h1 className="text-lg font-semibold">SA Test</h1>
      <button className="bg-sky-500 text-white rounded px-3 py-2" onClick={createTenant}>Crear/Actualizar Tenant</button>
      <button className="bg-emerald-500 text-white rounded px-3 py-2" onClick={createTech}>Crear Técnico</button>
      <button className="bg-indigo-500 text-white rounded px-3 py-2" onClick={setPlan}>Actualizar Plan/Límites</button>
      <p className="text-xs text-gray-500">Asegúrate de que tu UID esté en <code>/superadmins/{'{tuUid}'}</code>.</p>
    </div>
  )
}
