import { useEffect, useState } from 'react'
import { addDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from '../auth/useAuth'

type TechRow = { uid: string; name?: string; email?: string }
type Props = { mode: 'admin' | 'tech' }

export default function ServiceForm({ mode }: Props) {
  const { profile, loading } = useAuth()
  const tenantId = profile?.tenantId
  const [saving, setSaving] = useState(false)

  // campos
  const [customer, setCustomer] = useState('')
  const [address, setAddress] = useState('')
  const [brand, setBrand] = useState('Samsung')
  const [model, setModel] = useState('')
  const [notes, setNotes] = useState('')

  // selección de técnico (solo Admin)
  const [techs, setTechs] = useState<TechRow[]>([])
  const [assignedTechId, setAssignedTechId] = useState<string>('')

  useEffect(() => {
    if (!tenantId) return

    if (mode === 'admin') {
      ;(async () => {
        const qs = await getDocs(
          query(collection(db, 'tenants', tenantId, 'users'), where('role', '==', 'tech'))
        )
        const rows = qs.docs.map(d => ({ uid: d.id, ...(d.data() as any) }))
        setTechs(rows)
        if (rows[0]) setAssignedTechId(rows[0].uid)
      })()
    } else {
      // modo técnico: se asigna a sí mismo
      if (profile?.uid) setAssignedTechId(profile.uid)
    }
  }, [tenantId, mode, profile?.uid])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!tenantId || !profile?.uid) return

    // Validaciones mínimas
    if (mode === 'admin' && !assignedTechId) return
    if (mode === 'tech' && assignedTechId !== profile.uid) return

    setSaving(true)
    try {
      await addDoc(collection(db, 'tenants', tenantId, 'services'), {
        customer: customer.trim(),
        address: address.trim(),
        brand: brand.trim(),
        model: model.trim(),
        status: 'en_cola',
        assignedTechId,
        assignedTechName:
          mode === 'admin'
            ? techs.find(t => t.uid === assignedTechId)?.name || ''
            : profile.name || '',
        createdBy: { uid: profile.uid, role: profile.role },
        createdAt: serverTimestamp(),
        notes: notes.trim() || null,
      })
      // limpiar
      setCustomer('')
      setAddress('')
      setBrand('Samsung')
      setModel('')
      setNotes('')
    } finally {
      setSaving(false)
    }
  }

  // Mientras se resuelve el perfil/tenant, no renderizamos el form
  if (loading || !tenantId) return null

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-3">
      <h2 className="font-semibold">
        {mode === 'admin' ? 'Crear servicio (asignar técnico)' : 'Agregar servicio (mis servicios)'}
      </h2>

      {mode === 'admin' && (
        <div>
          <label className="text-sm text-gray-600">Técnico</label>
          <select
            className="border rounded px-3 py-2 w-full"
            value={assignedTechId}
            onChange={e => setAssignedTechId(e.target.value)}
            required
          >
            {techs.map(t => (
              <option key={t.uid} value={t.uid}>
                {t.name || t.email || t.uid}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-gray-600">Cliente</label>
          <input
            className="border rounded px-3 py-2 w-full"
            value={customer}
            onChange={e => setCustomer(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-sm text-gray-600">Dirección</label>
          <input
            className="border rounded px-3 py-2 w-full"
            value={address}
            onChange={e => setAddress(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-sm text-gray-600">Marca</label>
          <input
            className="border rounded px-3 py-2 w-full"
            value={brand}
            onChange={e => setBrand(e.target.value)}
          />
        </div>
        <div>
          <label className="text-sm text-gray-600">Modelo</label>
          <input
            className="border rounded px-3 py-2 w-full"
            value={model}
            onChange={e => setModel(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="text-sm text-gray-600">Notas</label>
        <textarea
          className="border rounded px-3 py-2 w-full"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
      </div>

      <button disabled={saving} className="bg-sky-600 text-white rounded px-3 py-2 disabled:opacity-50 cursor-pointer">
        {saving ? 'Guardando…' : 'Guardar servicio'}
      </button>
    </form>
  )
}
