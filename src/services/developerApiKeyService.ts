import type {
  ApiKey,
  ApiKeyStatus,
  DevEnvironment,
} from '../types/developer'
import { INITIAL_API_KEYS } from '../data/developerMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { appendDeveloperAuditLog } from './developerAuditService'

export const DEV_API_KEYS_KEY = 'payroute_dev_api_keys_v1'

function randomHex(len: number): string {
  const chars = '0123456789abcdef'
  let out = ''
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export function maskSimulatedKey(prefix: string, rawSuffix: string): string {
  const last4 = rawSuffix.slice(-4)
  return `${prefix}••••••••${last4}`
}

export function getApiKeys(filters?: {
  status?: ApiKeyStatus | 'ALL'
  environment?: DevEnvironment | 'ALL'
}): ApiKey[] {
  const all = safeReadArray<ApiKey>(DEV_API_KEYS_KEY, INITIAL_API_KEYS)
  if (!filters) return all
  return all.filter((k) => {
    if (filters.status && filters.status !== 'ALL' && k.status !== filters.status) {
      return false
    }
    if (
      filters.environment &&
      filters.environment !== 'ALL' &&
      k.environment !== filters.environment
    ) {
      return false
    }
    return true
  })
}

export function saveApiKeys(keys: ApiKey[]): void {
  safeWriteJson(DEV_API_KEYS_KEY, keys)
}

/**
 * Generates a simulated placeholder API key.
 * Returns `revealOnceValue` for immediate one-time copy; only the masked form is persisted.
 */
export function createApiKey(input: {
  name: string
  description: string
  environment: DevEnvironment
  merchantId: string
  merchantName: string
  expiresAt?: string | null
}): { success: boolean; error?: string; key?: ApiKey; revealOnceValue?: string } {
  if (!input.name.trim()) {
    return { success: false, error: 'Key name is required.' }
  }
  if (!input.merchantId.trim()) {
    return { success: false, error: 'Merchant assignment is required.' }
  }

  const prefix = input.environment === 'test' ? 'pk_test_sim_' : 'pk_live_ph_'
  const suffix = randomHex(24)
  const revealOnceValue = `${prefix}${suffix}`
  const maskedValue = maskSimulatedKey(prefix, suffix)

  const key: ApiKey = {
    id: `key-sim-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: input.name.trim(),
    description: input.description.trim(),
    prefix,
    maskedValue,
    environment: input.environment,
    merchantId: input.merchantId,
    merchantName: input.merchantName,
    status: 'Active',
    createdAt: new Date().toISOString(),
    expiresAt: input.expiresAt || null,
    lastUsedAt: null,
    isSimulated: true,
  }

  saveApiKeys([key, ...getApiKeys()])
  appendDeveloperAuditLog({
    action: 'API_KEY_CREATED',
    resource: key.id,
    description: `Created simulated ${key.environment} API key "${key.name}" for ${key.merchantName}.`,
  })
  return { success: true, key, revealOnceValue }
}

export function revokeApiKey(keyId: string): ApiKey | null {
  const all = getApiKeys()
  const idx = all.findIndex((k) => k.id === keyId)
  if (idx === -1) return null
  const updated: ApiKey = { ...all[idx], status: 'Revoked' }
  const next = [...all]
  next[idx] = updated
  saveApiKeys(next)
  appendDeveloperAuditLog({
    action: 'API_KEY_REVOKED',
    resource: keyId,
    description: `Revoked simulated API key "${updated.name}".`,
  })
  return updated
}

export function regenerateApiKey(
  keyId: string
): { key: ApiKey; revealOnceValue: string } | null {
  const all = getApiKeys()
  const idx = all.findIndex((k) => k.id === keyId)
  if (idx === -1) return null
  const current = all[idx]
  const suffix = randomHex(24)
  const revealOnceValue = `${current.prefix}${suffix}`
  const updated: ApiKey = {
    ...current,
    maskedValue: maskSimulatedKey(current.prefix, suffix),
    status: 'Active',
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
  }
  const next = [...all]
  next[idx] = updated
  saveApiKeys(next)
  appendDeveloperAuditLog({
    action: 'API_KEY_REGENERATED',
    resource: keyId,
    description: `Regenerated simulated API key "${updated.name}".`,
  })
  return { key: updated, revealOnceValue }
}

export function touchApiKeyLastUsed(keyId: string): void {
  const all = getApiKeys()
  const idx = all.findIndex((k) => k.id === keyId)
  if (idx === -1) return
  const next = [...all]
  next[idx] = { ...all[idx], lastUsedAt: new Date().toISOString() }
  saveApiKeys(next)
}

export function deleteApiKey(keyId: string): boolean {
  const all = getApiKeys()
  const next = all.filter((k) => k.id !== keyId)
  if (next.length === all.length) return false
  saveApiKeys(next)
  appendDeveloperAuditLog({
    action: 'API_KEY_DELETED',
    resource: keyId,
    description: `Deleted simulated API key record ${keyId}.`,
  })
  return true
}

export function resetApiKeysDemoData(): void {
  safeWriteJson(DEV_API_KEYS_KEY, [...INITIAL_API_KEYS])
}
