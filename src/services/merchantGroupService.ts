import type { MerchantGroup, RoutingStrategy } from '../types'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { appendMerchantAuditLog } from './merchantAuditService'
import { getMerchantById, getMerchants, updateMerchant } from './merchantService'

const GROUPS_STORAGE_KEY = 'payroute_merchant_groups_v1'

const INITIAL_GROUPS: MerchantGroup[] = [
  {
    id: 'grp-retail',
    name: 'Retail',
    description: 'Physical & hyperlocal consumer retail stores',
    merchantIds: ['MER-106'],
    defaultStrategy: 'Cost-Based',
    defaultFeePercent: 1.65,
    createdAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'grp-ecommerce',
    name: 'E-commerce',
    description: 'High-volume online marketplaces and D2C storefronts',
    merchantIds: ['MER-101'],
    defaultStrategy: 'Smart',
    defaultFeePercent: 1.75,
    createdAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'grp-restaurants',
    name: 'Restaurants',
    description: 'Food delivery, quick-service restaurants, and cloud kitchens',
    merchantIds: ['MER-103'],
    defaultStrategy: 'Latency-Based',
    defaultFeePercent: 1.55,
    createdAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'grp-travel',
    name: 'Travel',
    description: 'Airlines, hotels, and cross-border booking platforms',
    merchantIds: ['MER-104'],
    defaultStrategy: 'Failover',
    defaultFeePercent: 2.1,
    createdAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'grp-enterprise',
    name: 'Enterprise',
    description: 'Global B2B SaaS and enterprise billing accounts',
    merchantIds: ['MER-102'],
    defaultStrategy: 'Smart',
    defaultFeePercent: 2.0,
    createdAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'grp-smb',
    name: 'Small Business',
    description: 'Growing digital merchants and EdTech creators',
    merchantIds: ['MER-105', 'MER-107'],
    defaultStrategy: 'Priority',
    defaultFeePercent: 1.9,
    createdAt: '2026-06-01T10:00:00.000Z',
  },
]

function readGroups(): MerchantGroup[] {
  const list = safeReadArray<MerchantGroup>(GROUPS_STORAGE_KEY, INITIAL_GROUPS)
  return list.length > 0 ? list : [...INITIAL_GROUPS]
}

function saveGroups(groups: MerchantGroup[]): void {
  safeWriteJson(GROUPS_STORAGE_KEY, groups)
}

export interface MerchantGroupWithPerformance extends MerchantGroup {
  totalVolumeMinor: number
  totalTransactions: number
  avgSuccessRate: number
}

export function getMerchantGroups(): MerchantGroupWithPerformance[] {
  const groups = readGroups()
  const merchants = getMerchants()

  return groups.map((g) => {
    const members = merchants.filter(
      (m) => g.merchantIds.includes(m.merchantId) || m.groupId === g.id
    )
    const totalVolumeMinor = members.reduce(
      (s, m) => s + m.transactionVolumeMinor,
      0
    )
    const totalTransactions = members.reduce(
      (s, m) => s + m.transactionCount,
      0
    )
    const withTxns = members.filter((m) => m.transactionCount > 0)
    const avgSuccessRate =
      withTxns.length > 0
        ? Number(
            (
              withTxns.reduce((s, m) => s + m.successRate, 0) / withTxns.length
            ).toFixed(1)
          )
        : 0
    return {
      ...g,
      merchantIds: members.map((m) => m.merchantId),
      totalVolumeMinor,
      totalTransactions,
      avgSuccessRate,
    }
  })
}

export function createMerchantGroup(input: {
  name: string
  description: string
  defaultStrategy: RoutingStrategy
  defaultFeePercent: number
}): { success: boolean; error?: string; group?: MerchantGroup } {
  if (!input.name.trim()) {
    return { success: false, error: 'Group name is required.' }
  }
  const existing = readGroups()
  if (
    existing.some((g) => g.name.toLowerCase() === input.name.trim().toLowerCase())
  ) {
    return { success: false, error: 'A merchant group with this name already exists.' }
  }
  const created: MerchantGroup = {
    id: `grp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: input.name.trim(),
    description: input.description.trim() || 'Custom merchant group',
    merchantIds: [],
    defaultStrategy: input.defaultStrategy,
    defaultFeePercent: Math.max(0, input.defaultFeePercent),
    createdAt: new Date().toISOString(),
  }
  saveGroups([...existing, created])
  return { success: true, group: created }
}

export function updateMerchantGroup(
  groupId: string,
  updates: Partial<MerchantGroup>
): MerchantGroup | null {
  const all = readGroups()
  const idx = all.findIndex((g) => g.id === groupId)
  if (idx === -1) return null
  const updated = { ...all[idx], ...updates }
  const next = [...all]
  next[idx] = updated
  saveGroups(next)
  return updated
}

export function deleteMerchantGroup(groupId: string): boolean {
  const all = readGroups()
  const next = all.filter((g) => g.id !== groupId)
  if (next.length === all.length) return false
  saveGroups(next)
  return true
}

export function assignMerchantToGroup(
  merchantId: string,
  groupId: string
): void {
  const all = readGroups().map((g) => ({
    ...g,
    merchantIds:
      g.id === groupId
        ? Array.from(new Set([...g.merchantIds, merchantId]))
        : g.merchantIds.filter((id) => id !== merchantId),
  }))
  saveGroups(all)
  updateMerchant(merchantId, { groupId })
  const m = getMerchantById(merchantId)
  const grp = all.find((g) => g.id === groupId)
  if (m && grp) {
    appendMerchantAuditLog({
      merchantId,
      merchantName: m.merchantName,
      eventType: 'GROUP_UPDATED',
      description: `Assigned merchant to group "${grp.name}".`,
      newValue: grp.name,
    })
  }
}

export function removeMerchantFromGroup(
  merchantId: string,
  groupId: string
): void {
  const all = readGroups().map((g) =>
    g.id === groupId
      ? { ...g, merchantIds: g.merchantIds.filter((id) => id !== merchantId) }
      : g
  )
  saveGroups(all)
  updateMerchant(merchantId, { groupId: undefined })
}
