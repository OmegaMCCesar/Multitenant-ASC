import { useState } from 'react'
import { useServiceParts } from './useServiceParts'

export default function PartRequestPanel({ serviceId }: { serviceId: string }) {
  // ✅ pasa serviceId al hook
  const { requestPart, loading } = useServiceParts(serviceId)

  const [sku, setSku] = useState('')
  const [name, setName] = useState('')
  const [qty, setQty] = useState(1)
  const [msg, setMsg] = useState<string | null>(null)

  async function handleSend() {
    setMsg(null)
    if (!sku.trim()) { setMsg('SKU requerido'); return }
    try {
      await requestPart({ partCode: sku, description: name, qty })
      setSku(''); setName(''); setQty(1)
      setMsg('Solicitud enviada ✅')
    } catch (e: any) {
      setMsg('Error: ' + (e.message ?? String(e)))
    }
  }

  return (
    <div className="card p-4 space-y-3">
      <div className="font-semibold">Solicitar refacción</div>

      <input
        className="border rounded px-2 py-1 w-full"
        placeholder="SKU"
        value={sku}
        onChange={(e) => setSku(e.target.value)}
      />
      <input
        className="border rounded px-2 py-1 w-full"
        placeholder="Descripción / Nombre"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        type="number"
        min={1}
        className="border rounded px-2 py-1 w-28"
        value={qty}
        onChange={(e) => setQty(Math.max(1, parseInt(e.target.value || '1')))}
      />

      <button
        disabled={loading}
        className="px-3 py-2 rounded bg-sky-500 text-white disabled:opacity-50"
        onClick={handleSend}
      >
        {loading ? 'Enviando…' : 'Enviar solicitud'}
      </button>

      {msg && <div className="text-sm">{msg}</div>}
    </div>
  )
}
