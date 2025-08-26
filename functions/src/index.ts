// functions/src/index.ts
import { onCall, HttpsError, CallableRequest } from 'firebase-functions/v2/https'
import { initializeApp, getApps, getApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

/** Inicialización (modular, ESM) */
const app = getApps().length ? getApp() : initializeApp()
const auth = getAuth(app)
const db = getFirestore(app)

/** -------- Utilidades -------- */

const ALLOWED_ROLES = new Set([
  'manager', 'admin', 'administrativo', 'tracker', 'tech', 'store'
])

function assertString(x: unknown, name: string): asserts x is string {
  if (typeof x !== 'string' || !x.trim()) {
    throw new HttpsError('invalid-argument', `${name} requerido`)
  }
}

async function assertSuperAdmin(req: CallableRequest) {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Login requerido')
  const snap = await db.doc(`superadmins/${uid}`).get()
  if (!snap.exists) throw new HttpsError('permission-denied', 'Solo superadmin')
}

/** -------- Funciones (v2) -------- */

/** Crea/actualiza un tenant con plan y límites por rol. */
export const saCreateTenant = onCall(async (req) => {
  await assertSuperAdmin(req)

  const data = req.data ?? {}
  const { tenantId, name, plan, limits } = data

  assertString(tenantId, 'tenantId')
  assertString(name, 'name')

  const defaultLimits = { manager: 1, admin: 2, administrativo: 5, tracker: 5, tech: 10, store: 2 }
  const mergedLimits: Record<string, number> = { ...defaultLimits, ...(limits ?? {}) }

  // sanea límites
  for (const [k, v] of Object.entries(mergedLimits)) {
    if (typeof v !== 'number' || v < 0) mergedLimits[k] = defaultLimits[k as keyof typeof defaultLimits]
  }

  await db.doc(`tenants/${tenantId}`).set(
    {
      name: String(name).trim(),
      plan: (typeof plan === 'string' && plan.trim()) ? String(plan).trim() : 'basic',
      limits: mergedLimits,
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  )

  return { ok: true }
})

export const saSetUserClaims = onCall(async (req) => {
  await assertSuperAdmin(req)
  const { uid, tenantId, role } = req.data ?? {}
  if (!uid) throw new HttpsError('invalid-argument', 'uid requerido')
  const patch: Record<string, unknown> = {}
  if (tenantId) patch.tenantId = String(tenantId)
  if (role) patch.role = String(role)
  await auth.setCustomUserClaims(uid, patch)
  // Opcional: forzar a que el cliente actualice su token en el próximo refresh
  await auth.revokeRefreshTokens(uid)
  return { ok: true }
})

/** Actualiza plan y/o límites del tenant. */
export const saSetTenantPlan = onCall(async (req) => {
  await assertSuperAdmin(req)

  const data = req.data ?? {}
  const { tenantId, plan, limits } = data

  assertString(tenantId, 'tenantId')

  const patch: Record<string, unknown> = {}
  if (typeof plan === 'string' && plan.trim()) patch.plan = plan.trim()
  if (limits && typeof limits === 'object') patch.limits = limits

  if (!Object.keys(patch).length) return { ok: true }

  await db.doc(`tenants/${tenantId}`).set(patch, { merge: true })
  return { ok: true }
})

/** Crea un usuario en Auth y su perfil en /tenants/{tenantId}/users/{uid}, respetando límites. */
export const saCreateUser = onCall(async (req) => {
  await assertSuperAdmin(req)

  const data = req.data ?? {}
  const { tenantId, role, name, email, password } = data

  assertString(tenantId, 'tenantId')
  assertString(role, 'role')
  assertString(name, 'name')
  assertString(email, 'email')
  assertString(password, 'password')

  if (!ALLOWED_ROLES.has(role)) {
    throw new HttpsError('invalid-argument', `Rol no permitido: ${role}`)
  }

  const brands: string[] = Array.isArray(data?.brands) ? data.brands : []
  const products: string[] = Array.isArray(data?.products) ? data.products : []

  const tenantRef = db.doc(`tenants/${tenantId}`)

  // 1) Transacción: verificar límites actuales
  await db.runTransaction(async (tx) => {
    const tSnap = await tx.get(tenantRef)
    if (!tSnap.exists) throw new HttpsError('not-found', 'Tenant no existe')
    const limits = (tSnap.get('limits') || {}) as Record<string, number>
    const limit = limits[role]
    if (typeof limit === 'number') {
      const usersRef = db.collection(`tenants/${tenantId}/users`)
      const qSnap = await usersRef.where('role', '==', role).get()
      const used = qSnap.size
      if (used >= limit) {
        throw new HttpsError('failed-precondition', `Límite alcanzado para rol ${role} (${used}/${limit})`)
      }
    }
  })

  // 2) Crear usuario en Auth
  const u = await auth.createUser({
    email: String(email).trim(),
    password,
    displayName: String(name).trim(),
    disabled: false,
  })

  await auth.setCustomUserClaims(u.uid, { tenantId, role })

  // 3) Guardar perfil en Firestore (si falla, rollback en Auth)
  try {
    await db.doc(`tenants/${tenantId}/users/${u.uid}`).set({
      role,
      name: String(name).trim(),
      email: String(email).trim(),
      brands,
      products,
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    })
  } catch (e) {
    await auth.deleteUser(u.uid).catch(() => {})
    throw new HttpsError('internal', 'No se pudo guardar el perfil del usuario')
  }

  return { uid: u.uid }
})
