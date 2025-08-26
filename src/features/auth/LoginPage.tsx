import { useState } from 'react'
import { useAuth } from './useAuth'
import { Navigate } from 'react-router-dom'

export default function LoginPage() {
  const { user, login, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')

  if (!loading && user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      await login(email, pass)
    } catch (err: any) {
      setErr(err.message)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="card p-6 space-y-4 w-80">
        <h1 className="text-lg font-semibold">Login</h1>
        <input className="border rounded px-3 py-2 w-full" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="border rounded px-3 py-2 w-full" placeholder="Password" type="password" value={pass} onChange={e=>setPass(e.target.value)} />
        <button className="w-full bg-sky-500 text-white rounded py-2">Entrar</button>
        {err && <div className="text-red-600 text-sm">{err}</div>}
      </form>
    </div>
  )
}
