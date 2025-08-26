// tools/seed.cjs (CommonJS)
const { readFileSync } = require('node:fs')
const path = require('node:path')
const admin = require('firebase-admin')

const serviceAccountPath = path.join(__dirname, 'serviceAccount.json')
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'))

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
})

const auth = admin.auth()
const db = admin.firestore()

const TENANT_ID = 'reparaciones-rl'

async function ensureUser(email, password, displayName) {
  try {
    const u = await auth.getUserByEmail(email)
    return u
  } catch {
    return await auth.createUser({ email, password, displayName })
  }
}

async function main() {
  await db.doc(`tenants/${TENANT_ID}`).set({
    name: 'Reparaciones RL',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true })

  const adminUser = await ensureUser('admin@reparacionesrl.com', 'temporal123', 'Admin RL')
  await db.doc(`tenants/${TENANT_ID}/users/${adminUser.uid}`).set({
    role: 'admin',
    name: 'Admin RL',
    email: 'admin@reparacionesrl.com',
    active: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true })

  const techUser = await ensureUser('tecnico1@reparacionesrl.com', 'temporal123', 'Juan Pérez')
  await db.doc(`tenants/${TENANT_ID}/users/${techUser.uid}`).set({
    role: 'tech',
    name: 'Juan Pérez',
    email: 'tecnico1@reparacionesrl.com',
    brands: ['Samsung', 'Mabe'],
    products: ['Refrigerador', 'Lavadora'],
    active: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true })

  await db.collection(`tenants/${TENANT_ID}/services`).add({
    customer: 'Cliente Demo',
    address: 'Coyoacán, CDMX',
    brand: 'Samsung',
    model: 'RT38',
    assignedTechId: techUser.uid,
    status: 'en_cola',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })

  console.log('Seed listo ✅\nAdmin: admin@reparacionesrl.com\nTech:  tecnico1@reparacionesrl.com')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
