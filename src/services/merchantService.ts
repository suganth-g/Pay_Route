import type {
  GatewayId,
  ManagedMerchant,
  MerchantCategory,
  MerchantStatus,
} from '../types'
import { getTransactions } from './simulationService'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import {
  addMerchantNotification,
  appendMerchantAuditLog,
} from './merchantAuditService'

export type { ManagedMerchant, MerchantCategory, MerchantStatus }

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
    groupId: 'grp-ecommerce',
    businessProfile: {
      registeredBusinessName: 'Apex Retail India Pvt. Ltd.',
      businessType: 'Private Limited',
      industry: 'Online Retail',
      registrationNumber: 'SIM-CIN-U52100KA2024',
      website: 'https://apexretail.sim',
      description: 'Omnichannel consumer electronics and lifestyle marketplace.',
      contactPerson: 'Aarav Mehta',
      state: 'Karnataka',
      city: 'Bengaluru',
      address: '42 Residency Road, Bengaluru',
    },
    verification: {
      status: 'Approved',
      reviewerName: 'Admin (Simulated Reviewer)',
      reviewedAt: '2026-06-15T10:30:00.000Z',
      comments: 'Simulated documents verified cleanly.',
      checklist: {
        businessRegistrationVerified: true,
        taxIdVerified: true,
        addressProofVerified: true,
        websiteChecked: true,
      },
      documents: [
        {
          id: 'doc-101-1',
          docType: 'Business Registration',
          fileName: 'apex_incorp_sim.pdf',
          uploadedAt: '2026-06-15T09:00:00.000Z',
          status: 'Verified',
        },
        {
          id: 'doc-101-2',
          docType: 'Tax Identification',
          fileName: 'apex_tax_sim.pdf',
          uploadedAt: '2026-06-15T09:05:00.000Z',
          status: 'Verified',
        },
        {
          id: 'doc-101-3',
          docType: 'Address Proof',
          fileName: 'apex_address_sim.pdf',
          uploadedAt: '2026-06-15T09:10:00.000Z',
          status: 'Verified',
        },
      ],
      history: [
        {
          id: 'vh-101-1',
          action: 'Approved',
          actor: 'Admin (Simulated Reviewer)',
          comment: 'All simulated checks passed.',
          timestamp: '2026-06-15T10:30:00.000Z',
        },
      ],
    },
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
    groupId: 'grp-enterprise',
    businessProfile: {
      registeredBusinessName: 'NovaCloud Systems Inc.',
      businessType: 'Enterprise',
      industry: 'Cloud Software',
      registrationNumber: 'SIM-US-DE-99421',
      website: 'https://novacloud.sim',
      description: 'B2B subscription billing and developer cloud infrastructure.',
      contactPerson: 'Elena Rostova',
      state: 'California',
      city: 'San Francisco',
      address: '500 Howard Street, San Francisco',
    },
    verification: {
      status: 'Approved',
      reviewerName: 'Admin (Simulated Reviewer)',
      reviewedAt: '2026-07-02T14:00:00.000Z',
      comments: 'Approved for multi-currency card processing.',
      checklist: {
        businessRegistrationVerified: true,
        taxIdVerified: true,
        addressProofVerified: true,
        websiteChecked: true,
      },
      documents: [
        {
          id: 'doc-102-1',
          docType: 'Business Registration',
          fileName: 'novacloud_corp_sim.pdf',
          uploadedAt: '2026-07-02T11:00:00.000Z',
          status: 'Verified',
        },
      ],
      history: [],
    },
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
    groupId: 'grp-restaurants',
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
    groupId: 'grp-travel',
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
    groupId: 'grp-smb',
    isSimulated: true,
  },
  {
    merchantId: 'MER-106',
    merchantName: 'MetroMart Grocery',
    email: 'onboarding@metromart.sim',
    contactPhone: '+91-98000-10606',
    businessCategory: 'Retail',
    registrationDate: '2026-12-18',
    status: 'Pending',
    preferredGateway: 'Gateway A',
    country: 'IN',
    groupId: 'grp-retail',
    businessProfile: {
      registeredBusinessName: 'MetroMart Fresh Foods LLP',
      businessType: 'LLP',
      industry: 'Hyperlocal Retail',
      registrationNumber: 'SIM-LLP-AAFM4421',
      website: 'https://metromart.sim',
      description: 'Quick-commerce grocery delivery across metro hubs.',
      contactPerson: 'Priya Nair',
      state: 'Maharashtra',
      city: 'Mumbai',
      address: '18 Lower Parel West, Mumbai',
    },
    verification: {
      status: 'Pending',
      comments: 'Application submitted via simulated onboarding.',
      checklist: {
        businessRegistrationVerified: false,
        taxIdVerified: false,
        addressProofVerified: false,
        websiteChecked: false,
      },
      documents: [
        {
          id: 'doc-106-1',
          docType: 'Business Registration',
          fileName: 'metromart_llp_sim.pdf',
          uploadedAt: '2026-12-18T11:00:00.000Z',
          status: 'Uploaded',
        },
        {
          id: 'doc-106-2',
          docType: 'Tax Identification',
          fileName: 'metromart_tax_sim.pdf',
          uploadedAt: '2026-12-18T11:02:00.000Z',
          status: 'Uploaded',
        },
        {
          id: 'doc-106-3',
          docType: 'Address Proof',
          fileName: 'metromart_lease_sim.pdf',
          uploadedAt: '2026-12-18T11:05:00.000Z',
          status: 'Uploaded',
        },
      ],
      history: [
        {
          id: 'vh-106-1',
          action: 'Submitted',
          actor: 'Merchant Applicant',
          comment: 'Onboarding application submitted for verification.',
          timestamp: '2026-12-18T11:05:00.000Z',
        },
      ],
    },
    isSimulated: true,
  },
  {
    merchantId: 'MER-107',
    merchantName: 'VoltPay Digital',
    email: 'risk@voltpay.sim',
    contactPhone: '+91-98000-10707',
    businessCategory: 'Fintech',
    registrationDate: '2026-11-12',
    status: 'Suspended',
    preferredGateway: 'Gateway C',
    country: 'IN',
    groupId: 'grp-smb',
    isSimulated: true,
  },
]

function readMerchants(): ManagedMerchant[] {
  const list = safeReadArray<ManagedMerchant>(
    MERCHANTS_STORAGE_KEY,
    INITIAL_MERCHANTS
  )
  return list.length > 0 ? list : [...INITIAL_MERCHANTS]
}

export function saveMerchants(list: ManagedMerchant[]): void {
  safeWriteJson(MERCHANTS_STORAGE_KEY, list)
}

export interface MerchantWithStats extends ManagedMerchant {
  transactionVolumeMinor: number
  transactionCount: number
  successfulCount: number
  failedCount: number
  successRate: number
}

export function getMerchants(): MerchantWithStats[] {
  const list = readMerchants()
  const txns = getTransactions()
  return list.map((m) => {
    const mTxns = txns.filter((t) => t.merchantId === m.merchantId)
    const volumeMinor = mTxns.reduce((sum, t) => sum + t.amountMinor, 0)
    const successfulCount = mTxns.filter(
      (t) =>
        t.status === 'Payment Successful' ||
        t.status === 'Refund Initiated' ||
        t.status === 'Refund Completed'
    ).length
    const failedCount = mTxns.filter(
      (t) => t.status === 'Payment Failed' || t.status === 'Payment Timeout'
    ).length
    const successRate =
      mTxns.length > 0
        ? Number(((successfulCount / mTxns.length) * 100).toFixed(1))
        : 0
    return {
      ...m,
      transactionVolumeMinor: volumeMinor,
      transactionCount: mTxns.length,
      successfulCount,
      failedCount,
      successRate,
    }
  })
}

export function getMerchantById(id: string): MerchantWithStats | undefined {
  return getMerchants().find((m) => m.merchantId === id)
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
  input: Omit<ManagedMerchant, 'registrationDate' | 'isSimulated'> & {
    preferredGateway?: GatewayId
  }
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

  appendMerchantAuditLog({
    merchantId: next.merchantId,
    merchantName: next.merchantName,
    eventType: 'MERCHANT_CREATED',
    description: `Merchant registered with initial status "${next.status}".`,
    newValue: next.status,
  })
  addMerchantNotification({
    merchantId: next.merchantId,
    merchantName: next.merchantName,
    eventType: 'REGISTRATION',
    title: `New Merchant Registered: ${next.merchantName}`,
    description: `${next.merchantId} · Status: ${next.status}`,
    path: `/merchants/${next.merchantId}`,
  })

  return next
}

export function updateMerchant(
  merchantId: string,
  updates: Partial<ManagedMerchant>
): ManagedMerchant | null {
  const all = readMerchants()
  const idx = all.findIndex((m) => m.merchantId === merchantId)
  if (idx === -1) return null
  const prev = all[idx]
  const updated: ManagedMerchant = { ...prev, ...updates }
  const next = [...all]
  next[idx] = updated
  saveMerchants(next)

  if (updates.status && updates.status !== prev.status) {
    appendMerchantAuditLog({
      merchantId: updated.merchantId,
      merchantName: updated.merchantName,
      eventType: 'STATUS_CHANGED',
      description: `Merchant status changed from ${prev.status} to ${updates.status}.`,
      previousValue: prev.status,
      newValue: updates.status,
    })
    if (updates.status === 'Suspended') {
      addMerchantNotification({
        merchantId: updated.merchantId,
        merchantName: updated.merchantName,
        eventType: 'SUSPENDED',
        title: `Merchant Suspended: ${updated.merchantName}`,
        description: `${updated.merchantId} has been suspended.`,
        path: `/merchants/${updated.merchantId}`,
      })
    }
  } else {
    appendMerchantAuditLog({
      merchantId: updated.merchantId,
      merchantName: updated.merchantName,
      eventType: 'PROFILE_UPDATED',
      description: `Updated merchant profile metadata.`,
    })
  }

  return updated
}

export function transitionMerchantStatus(
  merchantId: string,
  targetStatus: MerchantStatus
): { success: boolean; error?: string; merchant?: ManagedMerchant } {
  const current = readMerchants().find((m) => m.merchantId === merchantId)
  if (!current) {
    return { success: false, error: 'Merchant not found.' }
  }
  if (current.status === 'Rejected' && targetStatus === 'Active') {
    return {
      success: false,
      error: 'Rejected merchants must be re-reviewed before activation.',
    }
  }
  const updated = updateMerchant(merchantId, { status: targetStatus })
  return updated
    ? { success: true, merchant: updated }
    : { success: false, error: 'Unable to update merchant status.' }
}

export function deleteMerchant(merchantId: string): boolean {
  const all = readMerchants()
  const next = all.filter((m) => m.merchantId !== merchantId)
  if (next.length === all.length) return false
  saveMerchants(next)
  return true
}

export function getMerchantDashboardSummary() {
  const list = getMerchants()
  const txns = getTransactions()
  const totalMerchants = list.length
  const activeMerchants = list.filter((m) => m.status === 'Active').length
  const inactiveMerchants = list.filter((m) => m.status === 'Inactive').length
  const pendingApprovals = list.filter(
    (m) => m.status === 'Pending' || m.status === 'Under Review'
  ).length
  const suspendedMerchants = list.filter((m) => m.status === 'Suspended').length
  const totalVolumeMinor = list.reduce(
    (sum, m) => sum + m.transactionVolumeMinor,
    0
  )

  const totalTxns = txns.length
  const okTxns = txns.filter(
    (t) =>
      t.status === 'Payment Successful' ||
      t.status === 'Refund Initiated' ||
      t.status === 'Refund Completed'
  ).length
  const failTxns = txns.filter(
    (t) => t.status === 'Payment Failed' || t.status === 'Payment Timeout'
  ).length

  const successRate =
    totalTxns > 0 ? Number(((okTxns / totalTxns) * 100).toFixed(1)) : 0
  const failureRate =
    totalTxns > 0 ? Number(((failTxns / totalTxns) * 100).toFixed(1)) : 0

  return {
    totalMerchants,
    activeMerchants,
    inactiveMerchants,
    pendingApprovals,
    suspendedMerchants,
    totalVolumeMinor,
    successRate,
    failureRate,
  }
}
