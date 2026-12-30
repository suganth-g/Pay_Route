import type {
  DevEnvironment,
  WebhookEndpoint,
  WebhookEventType,
} from '../types/developer'
import { INITIAL_WEBHOOK_ENDPOINTS } from '../data/developerMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { appendDeveloperAuditLog } from './developerAuditService'

export const DEV_WEBHOOKS_KEY = 'payroute_dev_webhooks_v1'

export function getWebhookEndpoints(): WebhookEndpoint[] {
  return safeReadArray<WebhookEndpoint>(
    DEV_WEBHOOKS_KEY,
    INITIAL_WEBHOOK_ENDPOINTS
  )
}

export function saveWebhookEndpoints(list: WebhookEndpoint[]): void {
  safeWriteJson(DEV_WEBHOOKS_KEY, list)
}

export function validateWebhookUrl(url: string): string | null {
  const trimmed = url.trim()
  if (!trimmed) return 'Endpoint URL is required.'
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'URL must start with https:// or http://.'
    }
    return null
  } catch {
    return 'Enter a valid example webhook URL (e.g. https://example.com/webhooks).'
  }
}

export interface WebhookEndpointInput {
  url: string
  description: string
  merchantId: string
  merchantName: string
  environment: DevEnvironment
  subscribedEvents: WebhookEventType[]
  maxRetryAttempts: number
  retryIntervalSec: number
  timeoutMs: number
}

export function createWebhookEndpoint(
  input: WebhookEndpointInput
): { success: boolean; error?: string; endpoint?: WebhookEndpoint } {
  const urlErr = validateWebhookUrl(input.url)
  if (urlErr) return { success: false, error: urlErr }
  if (input.subscribedEvents.length === 0) {
    return { success: false, error: 'Subscribe to at least one webhook event.' }
  }
  if (input.maxRetryAttempts < 1 || input.maxRetryAttempts > 10) {
    return { success: false, error: 'Max retry attempts must be between 1 and 10.' }
  }
  if (input.timeoutMs < 500 || input.timeoutMs > 30000) {
    return { success: false, error: 'Timeout simulation must be 500–30000 ms.' }
  }

  const nowIso = new Date().toISOString()
  const secretSuffix = Math.random().toString(16).slice(2, 6)
  const endpoint: WebhookEndpoint = {
    id: `wh-ep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    url: input.url.trim(),
    description: input.description.trim(),
    merchantId: input.merchantId,
    merchantName: input.merchantName,
    environment: input.environment,
    subscribedEvents: [...input.subscribedEvents],
    status: 'Enabled',
    maxRetryAttempts: Math.round(input.maxRetryAttempts),
    retryIntervalSec: Math.max(5, Math.round(input.retryIntervalSec)),
    timeoutMs: Math.round(input.timeoutMs),
    signingSecretMasked: `whsec_sim_••••••••${secretSuffix}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    isSimulated: true,
  }

  saveWebhookEndpoints([endpoint, ...getWebhookEndpoints()])
  appendDeveloperAuditLog({
    action: 'WEBHOOK_CREATED',
    resource: endpoint.id,
    description: `Created simulated webhook endpoint ${endpoint.url}.`,
  })
  return { success: true, endpoint }
}

export function updateWebhookEndpoint(
  id: string,
  patch: Partial<WebhookEndpointInput> & { status?: WebhookEndpoint['status']; signingSecretMasked?: string }
): WebhookEndpoint | null {
  const all = getWebhookEndpoints()
  const idx = all.findIndex((e) => e.id === id)
  if (idx === -1) return null
  const updated: WebhookEndpoint = {
    ...all[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  }
  const next = [...all]
  next[idx] = updated
  saveWebhookEndpoints(next)
  appendDeveloperAuditLog({
    action: 'WEBHOOK_UPDATED',
    resource: id,
    description: `Updated simulated webhook endpoint ${updated.url} (status: ${updated.status}).`,
  })
  return updated
}

export function toggleWebhookEndpoint(id: string): WebhookEndpoint | null {
  const existing = getWebhookEndpoints().find((e) => e.id === id)
  if (!existing) return null
  return updateWebhookEndpoint(id, {
    status: existing.status === 'Enabled' ? 'Disabled' : 'Enabled',
  })
}

export function deleteWebhookEndpoint(id: string): boolean {
  const all = getWebhookEndpoints()
  const next = all.filter((e) => e.id !== id)
  if (next.length === all.length) return false
  saveWebhookEndpoints(next)
  appendDeveloperAuditLog({
    action: 'WEBHOOK_DELETED',
    resource: id,
    description: `Deleted simulated webhook endpoint ${id}.`,
  })
  return true
}

export function resetWebhooksDemoData(): void {
  safeWriteJson(DEV_WEBHOOKS_KEY, [...INITIAL_WEBHOOK_ENDPOINTS])
}
