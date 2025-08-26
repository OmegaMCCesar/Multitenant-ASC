import { useState } from 'react'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../services/firebase'

export default function TechnicianForm({ tenantId }: { tenantId: string }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [brands, setBrands] = useState('')
  const [products, setProducts] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await addDoc(collection(db, 'tenants', tenantId, 'users'), {
      role: 'tech',
      name,
      email,
      brands: brands.split(','),
      products: products.split(','),
      createdAt: serverTimestamp()
    })
    alert('Técnico creado (ahora hay que darle user/pass en Firebase Auth)')
  }

  return (
    <form onSubmit={handleSubmit} className="card p-4 space-y-3">
      <h2 className="font-semibold">Crear técnico</h2>
      <input placeholder="Nombre" className="border rounded px-2 py-1 w-full" value={name} onChange={e=>setName(e.target.value)} />
      <input placeholder="Email" className="border rounded px-2 py-1 w-full" value={email} onChange={e=>setEmail(e.target.value)} />
      <input placeholder="Marcas (coma)" className="border rounded px-2 py-1 w-full" value={brands} onChange={e=>setBrands(e.target.value)} />
      <input placeholder="Productos (coma)" className="border rounded px-2 py-1 w-full" value={products} onChange={e=>setProducts(e.target.value)} />
      <button className="bg-sky-500 text-white rounded px-3 py-2">Crear</button>
    </form>
  )
}
