import type { ManagedGateway, ManagedGatewayStatus } from '../types'
import { INITIAL_MANAGED_GATEWAYS } from '../data/phase5MockData'

const GATEWAYS_STORAGE_KEY = 'payroute_managed_gateways_v1'

function readGateways(): ManagedGateway[] {
  try {
    const raw = window.localStorage.getItem(GATEWAYS_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(
        GATEWAYS_STORAGE_KEY,
        JSON.stringify(INITIAL_MANAGED_GATEWAYS)
      )
      return [...INITIAL_MANAGED_GATEWAYS]
    }
    const parsed = JSON.parse(raw) as ManagedGateway[]
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [...INITIAL_MANAGED_GATEWAYS]
  } catch {
    return [...INITIAL_MANAGED_GATEWAYS]
  }
}

export function saveGateways(gateways: ManagedGateway[]): void {
  try {
    window.localStorage.setItem(GATEWAYS_STORAGE_KEY, JSON.stringify(gateways))
  } catch {
    // Ignore storage quota errors in simulated mode
  }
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

export function createGateway(input: CreateGatewayInput): ManagedGateway {
  const all = readGateways()
  const newGateway: ManagedGateway = {
    ...input,
    id: `gw-${Date.now().toString(36)}`,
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
