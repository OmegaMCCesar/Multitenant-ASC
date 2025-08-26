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

  if (loading || !tenantId) return null

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl shadow p-4 md:p-6 space-y-4 w-full"
    >
      <h2 className="font-semibold text-base md:text-lg">
        {mode === 'admin'
          ? 'Crear servicio (asignar técnico)'
          : 'Agregar servicio (mis servicios)'}
      </h2>

      {mode === 'admin' && (
        <div className="flex flex-col">
          <label className="text-sm text-gray-600 mb-1">Técnico</label>
          <select
            className="border rounded-lg px-3 py-2 w-full text-sm md:text-base"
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

      {/* Grid responsive */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col">
          <label className="text-sm text-gray-600 mb-1">Cliente</label>
          <input
            className="border rounded-lg px-3 py-2 w-full text-sm md:text-base"
            value={customer}
            onChange={e => setCustomer(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col">
          <label className="text-sm text-gray-600 mb-1">Dirección</label>
          <input
            className="border rounded-lg px-3 py-2 w-full text-sm md:text-base"
            value={address}
            onChange={e => setAddress(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col">
          <label className="text-sm text-gray-600 mb-1">Marca</label>
          <input
            className="border rounded-lg px-3 py-2 w-full text-sm md:text-base"
            value={brand}
            onChange={e => setBrand(e.target.value)}
          />
        </div>
        <div className="flex flex-col">
          <label className="text-sm text-gray-600 mb-1">Modelo</label>
          <input
            className="border rounded-lg px-3 py-2 w-full text-sm md:text-base"
            value={model}
            onChange={e => setModel(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col">
        <label className="text-sm text-gray-600 mb-1">Notas</label>
        <textarea
          className="border rounded-lg px-3 py-2 w-full text-sm md:text-base"
          rows={3}
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
      </div>

      <button
        disabled={saving}
        className="w-full md:w-auto bg-sky-600 text-white rounded-lg px-4 py-2 text-sm md:text-base font-medium hover:bg-sky-700 transition disabled:opacity-50"
      >
        {saving ? 'Guardando…' : 'Guardar servicio'}
      </button>
    </form>
  )
}
