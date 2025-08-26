import { onIdTokenChanged, signInWithEmailAndPassword, signOut, User } from 'firebase/auth'
import { auth, db } from '../../services/firebase'
import { collectionGroup, getDocs, limit, query, where, documentId } from 'firebase/firestore'
import { createContext, useContext, useEffect, useRef, useState } from 'react'

export type Role = 'manager' | 'admin' | 'administrativo' | 'tracker' | 'tech' | 'store'
export interface SessionProfile {
  uid: string
  tenantId?: string
  role?: Role
  name?: string
  email?: string
}

type Ctx = {
  user: User | null
  profile: SessionProfile | null
  loading: boolean
  login: (email: string, pass: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthCtx = createContext<Ctx>({
  user: null,
  profile: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<SessionProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const initialResolved = useRef(false)

  useEffect(() => {
    let unsub = () => {}

    async function boot() {
      try { await (auth as any).authStateReady?.() } catch {}

      unsub = onIdTokenChanged(auth, async (u) => {
  if (!initialResolved.current) initialResolved.current = true
  setUser(u)

  if (!u) { setProfile(null); setLoading(false); return }

  try {
    // 👇 Lee las Custom Claims
    const token = await u.getIdTokenResult()
    const claims = token.claims as any
    const claimTenant: string | undefined = claims.tenantId
    const claimRole: string | undefined = claims.role

    if (claimTenant) {
      // Si ya tenemos tenantId en claims, leemos el perfil directo por ruta conocida
      // /tenants/{tenantId}/users/{uid}
      try {
        const { getDoc, doc } = await import('firebase/firestore')
        const ref = doc(db, 'tenants', claimTenant, 'users', u.uid)
        const snap = await getDoc(ref)
        const data = snap.exists() ? snap.data() as any : {}
        setProfile({
          uid: u.uid,
          email: u.email ?? '',
          name: data?.name ?? u.displayName ?? '',
          role: (data?.role ?? claimRole) as Role | undefined,
          tenantId: claimTenant,
        })
      } catch {
        // Si falla la lectura (reglas o doc ausente), igual publicamos lo de claims
        setProfile({
          uid: u.uid,
          email: u.email ?? '',
          name: u.displayName ?? '',
          role: claimRole as Role | undefined,
          tenantId: claimTenant,
        })
      }
    } else {
      // Sin tenantId en claims → podría ser superadmin
      setProfile({
        uid: u.uid,
        email: u.email ?? '',
        name: u.displayName ?? '',
        role: claimRole as Role | undefined, // suele ir vacío para SA
      })
    }
  } catch {
    setProfile({
      uid: u.uid,
      email: u.email ?? '',
      name: u.displayName ?? '',
    })
  } finally {
    setLoading(false)
  }
})

    }

    boot()
    return () => unsub()
  }, [])

  const login = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass)
  }
  const logout = async () => {
    await signOut(auth)
  }

  return (
    <AuthCtx.Provider value={{ user, profile, loading, login, logout }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
