import type { ManagedGateway, ManagedGatewayStatus } from '../types'
import { INITIAL_MANAGED_GATEWAYS } from '../data/phase5MockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'

const GATEWAYS_STORAGE_KEY = 'payroute_managed_gateways_v1'

function readGateways(): ManagedGateway[] {
  const list = safeReadArray<ManagedGateway>(
    GATEWAYS_STORAGE_KEY,
    INITIAL_MANAGED_GATEWAYS
  )
  return list.length > 0 ? list : [...INITIAL_MANAGED_GATEWAYS]
}

export function saveGateways(gateways: ManagedGateway[]): void {
  safeWriteJson(GATEWAYS_STORAGE_KEY, gateways)
}

export function getGateways(): ManagedGateway[] {
  return readGateways().sort((a, b) => a.priority - b.priority)
}

export function getGatewayById(id: string): ManagedGateway | undefined {
  return readGateways().find((g) => g.id === id)
}

export type CreateGatewayInput = Omit<
  ManagedGateway,
  | 'id'
  | 'createdAt'
  | 'isSimulated'
  | 'successRate'
  | 'failureRate'
  | 'avgLatencyMs'
  | 'p95LatencyMs'
  | 'availabilityPercent'
  | 'errorRatePercent'
  | 'totalTransactions'
  | 'healthScore'
  | 'lastHealthCheck'
  | 'circuitBreaker'
  | 'consecutiveFailures'
>

export function validateGatewayInput(
  input: CreateGatewayInput,
  existingGatewayId?: string
): string | null {
  if (!input.name.trim()) return 'Gateway name is required.'
  if (!input.merchantCode.trim()) return 'Merchant code is required.'
  if (input.supportedCurrencies.length === 0) {
    return 'Select at least one supported currency.'
  }
  if (input.supportedMethods.length === 0) {
    return 'Select at least one supported payment method.'
  }
  if (input.minAmountMinor < 0 || input.maxAmountMinor <= 0) {
    return 'Transaction limits must be valid positive amounts.'
  }
  if (input.minAmountMinor > input.maxAmountMinor) {
    return 'Minimum transaction limit cannot exceed maximum limit.'
  }
  if (input.feePercent < 0 || input.feePercent > 100) {
    return 'Processing fee percentage must be between 0 and 100.'
  }
  if (input.weightPercent < 0 || input.weightPercent > 100) {
    return 'Weight percentage must be between 0 and 100.'
  }

  const all = readGateways()
  const dupName = all.find(
    (g) =>
      g.name.toLowerCase() === input.name.trim().toLowerCase() &&
      g.id !== existingGatewayId
  )
  if (dupName) {
    return `A gateway named "${input.name.trim()}" already exists.`
  }

  const dupCode = all.find(
    (g) =>
      g.merchantCode.toLowerCase() === input.merchantCode.trim().toLowerCase() &&
      g.id !== existingGatewayId
  )
  if (dupCode) {
    return `Merchant code "${input.merchantCode.trim()}" is already assigned to ${dupCode.name}.`
  }

  return null
}

export function createGateway(input: CreateGatewayInput): ManagedGateway {
  const all = readGateways()
  const uniqueSuffix = Math.random().toString(36).slice(2, 6)
  const newGateway: ManagedGateway = {
    ...input,
    id: `gw-${Date.now().toString(36)}-${uniqueSuffix}`,
    successRate: 97.5,
    failureRate: 2.5,
    avgLatencyMs: 310,
    p95LatencyMs: 520,
    availabilityPercent: 99.8,
    errorRatePercent: 0.5,
    totalTransactions: 0,
    healthScore: 95,
    lastHealthCheck: new Date().toISOString(),
    circuitBreaker: 'Closed',
    consecutiveFailures: 0,
    createdAt: new Date().toISOString(),
    isSimulated: true,
  }
  saveGateways([...all, newGateway])
  return newGateway
}

export function updateGateway(
  id: string,
  updates: Partial<ManagedGateway>
): ManagedGateway | null {
  const all = readGateways()
  const idx = all.findIndex((g) => g.id === id)
  if (idx === -1) return null
  const updated: ManagedGateway = { ...all[idx], ...updates }
  const next = [...all]
  next[idx] = updated
  saveGateways(next)
  return updated
}

export function deleteGateway(id: string): boolean {
  const all = readGateways()
  const next = all.filter((g) => g.id !== id)
  if (next.length === all.length) return false
  saveGateways(next)
  return true
}

export function toggleGatewayEnabled(id: string): ManagedGateway | null {
  const gw = getGatewayById(id)
  if (!gw) return null
  const nextEnabled = !gw.enabled
  const nextStatus: ManagedGatewayStatus = nextEnabled
    ? gw.status === 'Inactive'
      ? 'Active'
      : gw.status
    : 'Inactive'
  return updateGateway(id, { enabled: nextEnabled, status: nextStatus })
}

export function validateEnabledWeights(): { valid: boolean; total: number } {
  const enabled = readGateways().filter((g) => g.enabled)
  const total = enabled.reduce((sum, g) => sum + g.weightPercent, 0)
  return { valid: total === 100, total }
}
