import { useEffect, useMemo, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db, functions } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

type Limits = Partial<Record<'manager'|'admin'|'administrativo'|'tracker'|'tech'|'store', number>>
const DEFAULT_LIMITS: Limits = { manager:1, admin:2, administrativo:5, tracker:5, tech:10, store:2 }

export default function SuperAdminPanel() {
  const { user } = useAuth()
  const [tab, setTab] = useState<'tenants'|'users'|'plans'>('tenants')

  if (!user) return <div className="card p-6">Inicia sesión con tu cuenta de superadmin.</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">SuperAdmin Panel</h1>
        <div className="rounded bg-gray-100 px-3 py-1 text-sm">UID: {user.uid}</div>
      </div>

      <div className="flex gap-2">
        <TabBtn active={tab==='tenants'} onClick={()=>setTab('tenants')}>Tenants</TabBtn>
        <TabBtn active={tab==='users'}   onClick={()=>setTab('users')}>Usuarios</TabBtn>
        <TabBtn active={tab==='plans'}   onClick={()=>setTab('plans')}>Planes</TabBtn>
      </div>

      {tab==='tenants' && <TenantsTab/>}
      {tab==='users'   && <UsersTab/>}
      {tab==='plans'   && <PlansTab/>}
    </div>
  )
}

function TabBtn({active, children, onClick}:{active:boolean; children:React.ReactNode; onClick:()=>void}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-lg border ${active ? 'bg-sky-50 border-sky-300 text-sky-700' : 'bg-white border-gray-200'}`}
    >
      {children}
    </button>
  )
}

/* -------------------- Tenants -------------------- */

function TenantsTab() {
  const [tenants, reloadTenants] = useTenants()
  const [tenantId, setTenantId] = useState('')
  const [name, setName] = useState('')
  const [plan, setPlan] = useState('basic')
  const [limits, setLimits] = useState<Limits>(DEFAULT_LIMITS)
  const [msg, setMsg] = useState('')

  function loadToForm(t?: TenantRow) {
    if (!t) return
    setTenantId(t.id)
    setName(t.name || t.id)
    setPlan(t.plan || 'basic')
    setLimits(t.limits || DEFAULT_LIMITS)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      const saCreateTenant = httpsCallable(functions, 'saCreateTenant')
      await saCreateTenant({ tenantId: tenantId.trim(), name: name.trim(), plan, limits })
      setMsg('Tenant guardado ✅')
      await reloadTenants()
    } catch (e:any) {
      setMsg('Error: ' + (e.message ?? String(e)))
    }
  }

  return (
    <div className="grid grid-cols-2 gap-6">
      <form onSubmit={handleSubmit} className="card p-6 space-y-3">
        <h2 className="font-semibold">Crear / Actualizar Tenant</h2>
        <input className="border rounded px-3 py-2 w-full" placeholder="tenantId (slug)"
               value={tenantId} onChange={e=>setTenantId(e.target.value)} required />
        <input className="border rounded px-3 py-2 w-full" placeholder="Nombre"
               value={name} onChange={e=>setName(e.target.value)} required />
        <select className="border rounded px-3 py-2 w-full" value={plan} onChange={e=>setPlan(e.target.value)}>
          <option value="basic">basic</option>
          <option value="pro">pro</option>
          <option value="enterprise">enterprise</option>
        </select>

        <div className="space-y-2">
          <div className="text-sm text-gray-600">Límites por rol</div>
          <LimitsEditor limits={limits} onChange={setLimits}/>
        </div>

        <button className="bg-sky-600 text-white rounded px-3 py-2">Guardar</button>
        {msg && <div className="text-sm mt-2">{msg}</div>}
      </form>

      <div className="space-y-3">
        <h2 className="font-semibold">Tenants existentes</h2>
        <div className="space-y-2">
          {tenants.map(t => (
            <div key={t.id} className="card p-4 flex items-center justify-between">
              <div>
                <div className="font-medium">{t.name || t.id}</div>
                <div className="text-sm text-gray-600">ID: {t.id} · Plan: {t.plan || '—'}</div>
                <div className="text-xs text-gray-500">
                  Límites: {Object.entries(t.limits || {}).map(([k,v])=>`${k}:${v}`).join(', ') || '—'}
                </div>
              </div>
              <button className="text-sky-700 underline" onClick={()=>loadToForm(t)}>Editar</button>
            </div>
          ))}
          {tenants.length===0 && <div className="card p-6 text-gray-600">No hay tenants.</div>}
        </div>
      </div>
    </div>
  )
}

/* -------------------- Usuarios -------------------- */

function UsersTab() {
  const [tenants] = useTenants()
  const [tenantId, setTenantId] = useState('')
  const [role, setRole] = useState<'manager'|'admin'|'administrativo'|'tracker'|'tech'|'store'>('tech')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('Temporal#123')
  const [brands, setBrands] = useState('Samsung,Mabe')
  const [products, setProducts] = useState('Lavadora,Refrigerador')
  const [msg, setMsg] = useState('')
  const [rows, setRows] = useState<any[]>([])
  const selected = useMemo(()=>tenants.find(t=>t.id===tenantId),[tenantId,tenants])

  useEffect(()=>{ if (tenants[0] && !tenantId) setTenantId(tenants[0].id) },[tenants])

  async function loadUsers() {
    if (!tenantId) return
    const qs = await getDocs(query(collection(db, 'tenants', tenantId, 'users'), where('role','==', role)))
    setRows(qs.docs.map(d=>({ id: d.id, ...(d.data() as any) })))
  }
  useEffect(()=>{ loadUsers() },[tenantId, role])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      const saCreateUser = httpsCallable(functions, 'saCreateUser')
      const res = await saCreateUser({
        tenantId, role, name, email, password,
        brands: brands.split(',').map(s=>s.trim()).filter(Boolean),
        products: products.split(',').map(s=>s.trim()).filter(Boolean),
      })
      setMsg('Usuario creado ✅ UID: ' + (res.data as any).uid)
      setName(''); setEmail('')
      await loadUsers()
    } catch (e:any) {
      setMsg('Error: ' + (e.message ?? String(e)))
    }
  }

  return (
    <div className="grid grid-cols-2 gap-6">
      <form onSubmit={handleCreate} className="card p-6 space-y-3">
        <h2 className="font-semibold">Crear usuario en tenant</h2>

        <select className="border rounded px-3 py-2 w-full" value={tenantId} onChange={e=>setTenantId(e.target.value)}>
          {tenants.map(t => <option key={t.id} value={t.id}>{t.id} — {t.name || t.id}</option>)}
        </select>

        <select className="border rounded px-3 py-2 w-full" value={role} onChange={e=>setRole(e.target.value as any)}>
          <option value="manager">manager</option>
          <option value="admin">admin</option>
          <option value="administrativo">administrativo</option>
          <option value="tracker">tracker</option>
          <option value="tech">tech</option>
          <option value="store">store</option>
        </select>

        <input className="border rounded px-3 py-2 w-full" placeholder="Nombre" value={name} onChange={e=>setName(e.target.value)} required />
        <input className="border rounded px-3 py-2 w-full" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
        <input className="border rounded px-3 py-2 w-full" placeholder="Contraseña temporal" value={password} onChange={e=>setPassword(e.target.value)} required />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm text-gray-600">Marcas (coma)</label>
            <input className="border rounded px-3 py-2 w-full" value={brands} onChange={e=>setBrands(e.target.value)} />
          </div>
          <div>
            <label className="text-sm text-gray-600">Productos (coma)</label>
            <input className="border rounded px-3 py-2 w-full" value={products} onChange={e=>setProducts(e.target.value)} />
          </div>
        </div>

        <button className="bg-emerald-600 text-white rounded px-3 py-2">Crear usuario</button>
        {msg && <div className="text-sm mt-2">{msg}</div>}
        {selected && (
          <p className="text-xs text-gray-500 mt-1">
            Límite de <b>{role}</b> en <b>{selected.id}</b>: {selected.limits?.[role] ?? '—'} (el backend bloquea si excedes)
          </p>
        )}
      </form>

      <div className="space-y-3">
        <h2 className="font-semibold">Usuarios ({role}) en {tenantId || '—'}</h2>
        <div className="space-y-2">
          {rows.map(u => (
            <div key={u.id} className="card p-4">
              <div className="font-medium">{u.name} <span className="text-xs text-gray-500">({u.role})</span></div>
              <div className="text-sm text-gray-600">{u.email}</div>
              <div className="text-xs text-gray-500">Marcas: {u.brands?.join(', ') || '—'} · Productos: {u.products?.join(', ') || '—'}</div>
            </div>
          ))}
          {rows.length===0 && <div className="card p-6 text-gray-600">Sin usuarios para ese rol.</div>}
        </div>
      </div>
    </div>
  )
}

/* -------------------- Planes -------------------- */

function PlansTab() {
  const [tenants, reload] = useTenants()
  const [tenantId, setTenantId] = useState('')
  const [plan, setPlan] = useState('basic')
  const [limitsText, setLimitsText] = useState(JSON.stringify(DEFAULT_LIMITS, null, 2))
  const [msg, setMsg] = useState('')

  useEffect(()=> {
    if (tenants[0] && !tenantId) {
      const t = tenants[0]
      setTenantId(t.id)
      setPlan(t.plan || 'basic')
      setLimitsText(JSON.stringify(t.limits || DEFAULT_LIMITS, null, 2))
    }
  }, [tenants])

  useEffect(()=> {
    const t = tenants.find(x => x.id === tenantId)
    if (t) {
      setPlan(t.plan || 'basic')
      setLimitsText(JSON.stringify(t.limits || DEFAULT_LIMITS, null, 2))
    }
  }, [tenantId])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      const limits = JSON.parse(limitsText)
      const saSetTenantPlan = httpsCallable(functions, 'saSetTenantPlan')
      await saSetTenantPlan({ tenantId, plan, limits })
      setMsg('Plan/Límites actualizados ✅')
      await reload()
    } catch (e:any) {
      setMsg('Error: ' + (e.message ?? String(e)))
    }
  }

  return (
    <form onSubmit={handleSave} className="card p-6 space-y-3">
      <h2 className="font-semibold">Editar plan y límites</h2>
      <select className="border rounded px-3 py-2 w-full" value={tenantId} onChange={e=>setTenantId(e.target.value)}>
        {tenants.map(t => <option key={t.id} value={t.id}>{t.id} — {t.name || t.id}</option>)}
      </select>
      <select className="border rounded px-3 py-2 w-full" value={plan} onChange={e=>setPlan(e.target.value)}>
        <option value="basic">basic</option>
        <option value="pro">pro</option>
        <option value="enterprise">enterprise</option>
      </select>
      <textarea className="border rounded px-3 py-2 w-full h-48 font-mono"
                value={limitsText} onChange={e=>setLimitsText(e.target.value)}
                spellCheck={false}/>
      <button className="bg-indigo-600 text-white rounded px-3 py-2">Guardar</button>
      {msg && <div className="text-sm mt-2">{msg}</div>}
    </form>
  )
}

/* -------------------- Hooks/Model -------------------- */

type TenantRow = { id: string; name?: string; plan?: string; limits?: Limits }

function useTenants(): [TenantRow[], ()=>Promise<void>] {
  const [rows, setRows] = useState<TenantRow[]>([])
  async function reload() {
    const qs = await getDocs(collection(db, 'tenants'))
    setRows(qs.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
  }
  useEffect(()=>{ reload() },[])
  return [rows, reload]
}

function LimitsEditor({ limits, onChange }:{limits:Limits; onChange:(l:Limits)=>void}) {
  function set(key: keyof Limits, val: number) {
    onChange({ ...limits, [key]: val })
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {(['manager','admin','administrativo','tracker','tech','store'] as (keyof Limits)[]).map(k => (
        <label key={k} className="flex items-center gap-2">
          <span className="w-32 text-sm capitalize">{k}</span>
          <input type="number" min={0} className="border rounded px-2 py-1 w-24"
                 value={limits?.[k] ?? 0}
                 onChange={e=>set(k, Math.max(0, Number(e.target.value)||0))}/>
        </label>
      ))}
    </div>
  )
}
