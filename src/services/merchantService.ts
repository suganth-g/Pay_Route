import type { GatewayId } from '../types'
import { getTransactions } from './simulationService'

export type MerchantStatus = 'Active' | 'Inactive'

export type MerchantCategory =
  | 'E-Commerce'
  | 'SaaS'
  | 'Food & Delivery'
  | 'Travel & Hospitality'
  | 'EdTech'
  | 'Fintech'

export interface ManagedMerchant {
  merchantId: string
  merchantName: string
  email: string
  contactPhone: string
  businessCategory: MerchantCategory
  registrationDate: string
  status: MerchantStatus
  preferredGateway: GatewayId
  country: string
  isSimulated: true
}

const MERCHANTS_STORAGE_KEY = 'payroute_managed_merchants_v1'

const INITIAL_MERCHANTS: ManagedMerchant[] = [
  {
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    email: 'ops@apexretail.sim',
    contactPhone: '+91-98000-10101',
    businessCategory: 'E-Commerce',
    registrationDate: '2026-06-15',
    status: 'Active',
    preferredGateway: 'Gateway A',
    country: 'IN',
    isSimulated: true,
  },
  {
    merchantId: 'MER-102',
    merchantName: 'NovaCloud SaaS',
    email: 'billing@novacloud.sim',
    contactPhone: '+1-415-555-0102',
    businessCategory: 'SaaS',
    registrationDate: '2026-07-02',
    status: 'Active',
    preferredGateway: 'Gateway B',
    country: 'US',
    isSimulated: true,
  },
  {
    merchantId: 'MER-103',
    merchantName: 'UrbanBite Delivery',
    email: 'payments@urbanbite.sim',
    contactPhone: '+91-98000-10303',
    businessCategory: 'Food & Delivery',
    registrationDate: '2026-08-19',
    status: 'Active',
    preferredGateway: 'Gateway C',
    country: 'IN',
    isSimulated: true,
  },
  {
    merchantId: 'MER-104',
    merchantName: 'SwiftTravel Booking',
    email: 'finance@swifttravel.sim',
    contactPhone: '+44-20-7946-0104',
    businessCategory: 'Travel & Hospitality',
    registrationDate: '2026-09-10',
    status: 'Active',
    preferredGateway: 'Gateway B',
    country: 'GB',
    isSimulated: true,
  },
  {
    merchantId: 'MER-105',
    merchantName: 'FinEdge Learning',
    email: 'accounts@finedge.sim',
    contactPhone: '+91-98000-10505',
    businessCategory: 'EdTech',
    registrationDate: '2026-10-04',
    status: 'Inactive',
    preferredGateway: 'Gateway A',
    country: 'IN',
    isSimulated: true,
  },
]

function readMerchants(): ManagedMerchant[] {
  try {
    const raw = window.localStorage.getItem(MERCHANTS_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(
        MERCHANTS_STORAGE_KEY,
        JSON.stringify(INITIAL_MERCHANTS)
      )
      return [...INITIAL_MERCHANTS]
    }
    const parsed = JSON.parse(raw) as ManagedMerchant[]
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [...INITIAL_MERCHANTS]
  } catch {
    return [...INITIAL_MERCHANTS]
  }
}

function saveMerchants(list: ManagedMerchant[]): void {
  try {
    window.localStorage.setItem(MERCHANTS_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota errors
  }
}

export interface MerchantWithStats extends ManagedMerchant {
  transactionVolumeMinor: number
  transactionCount: number
}

export function getMerchants(): MerchantWithStats[] {
  const list = readMerchants()
  const txns = getTransactions()
  return list.map((m) => {
    const mTxns = txns.filter((t) => t.merchantId === m.merchantId)
    const volumeMinor = mTxns.reduce((sum, t) => sum + t.amountMinor, 0)
    return {
      ...m,
      transactionVolumeMinor: volumeMinor,
      transactionCount: mTxns.length,
    }
  })
}

export function validateMerchantInput(
  input: Omit<ManagedMerchant, 'registrationDate' | 'isSimulated'>,
  existingOriginalId?: string
): string | null {
  if (!input.merchantId.trim()) return 'Merchant ID is required.'
  if (!input.merchantName.trim()) return 'Merchant Name is required.'
  if (!input.email.trim()) return 'Email is required.'
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(input.email.trim())) return 'Enter a valid email address.'

  const all = readMerchants()
  const idConflict = all.find(
    (m) =>
      m.merchantId.toLowerCase() === input.merchantId.trim().toLowerCase() &&
      m.merchantId !== existingOriginalId
  )
  if (idConflict) return `Merchant ID "${input.merchantId.trim()}" already exists.`

  const emailConflict = all.find(
    (m) =>
      m.email.toLowerCase() === input.email.trim().toLowerCase() &&
      m.merchantId !== existingOriginalId
  )
  if (emailConflict) return `Email "${input.email.trim()}" is already registered.`

  return null
}

export function createMerchant(
  input: Omit<ManagedMerchant, 'registrationDate' | 'isSimulated'>
): ManagedMerchant {
  const all = readMerchants()
  const next: ManagedMerchant = {
    ...input,
    merchantId: input.merchantId.trim(),
    merchantName: input.merchantName.trim(),
    email: input.email.trim(),
    registrationDate: new Date().toISOString().slice(0, 10),
    isSimulated: true,
  }
  saveMerchants([next, ...all])
  return next
}

export function updateMerchant(
  merchantId: string,
  updates: Partial<ManagedMerchant>
): ManagedMerchant | null {
  const all = readMerchants()
  const idx = all.findIndex((m) => m.merchantId === merchantId)
  if (idx === -1) return null
  const updated: ManagedMerchant = { ...all[idx], ...updates }
  const next = [...all]
  next[idx] = updated
  saveMerchants(next)
  return updated
}

export function deleteMerchant(merchantId: string): boolean {
  const all = readMerchants()
  const next = all.filter((m) => m.merchantId !== merchantId)
  if (next.length === all.length) return false
  saveMerchants(next)
  return true
}
