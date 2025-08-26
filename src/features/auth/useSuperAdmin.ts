import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../../services/firebase'
import { useAuth } from './useAuth'

export function useSuperAdmin() {
  const { user } = useAuth()
  const [isSA, setIsSA] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      try {
        console.log('[SA] user uid=', user?.uid)
        if (!user?.uid) { setIsSA(false); setLoading(false); return }

        const ref = doc(db, 'superadmins', user.uid) // OJO: nombre exacto 'superadmins'
        const snap = await getDoc(ref)
        console.log('[SA] snap.exists=', snap.exists())
        setIsSA(snap.exists())
      } catch (e) {
        console.error('[SA] error leyendo superadmins:', e)
        setIsSA(false)
      } finally {
        setLoading(false)
      }
    })()
  }, [user?.uid])

  return { isSA, loading }
}
