export type Role = 'owner' | 'manager' | 'admin' | 'tech' | 'store'
export type ServiceStatus = 'en_cola' | 'iniciado' | 'en_proceso' | 'terminado' | 'cancelado'


export interface Claims {
uid: string
tenantId: string // técnico SOLO pertenece a 1 tenant
role: Role
}


export interface Tenant { id: string; name: string; logoUrl?: string }


export interface Service {
id: string
tenantId: string
customerId: string
assignedTechId: string
brand: 'Samsung' | 'Mabe' | 'Otro'
model?: string
serial?: string
address?: string
scheduledAt?: number
status: ServiceStatus
timestamps: { created: number; started?: number; finished?: number }
costs: { labor: number; partsTotal: number; consumablesTotal: number; travel?: number; tax?: number; total: number }
payment?: { method?: 'cash' | 'card' | 'transfer'; paid?: boolean; receiptUrl?: string }
notes?: string
}


export interface ServicePart {
id: string
tenantId: string
serviceId: string
itemId: string
name: string
qtyRequested: number
qtyDelivered: number
qtyUsed: number
status: 'requested' | 'delivered' | 'returned'
photoUrls?: string[]
}