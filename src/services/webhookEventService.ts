import type {
  DevEnvironment,
  WebhookDeliveryStatus,
  WebhookEvent,
  WebhookEventCategory,
  WebhookEventType,
} from '../types/developer'
import {
  INITIAL_WEBHOOK_EVENTS,
  WEBHOOK_EVENT_CATALOG,
} from '../data/developerMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { appendDeveloperAuditLog } from './developerAuditService'

export const DEV_WEBHOOK_EVENTS_KEY = 'payroute_dev_webhook_events_v1'

export function getWebhookEvents(filters?: {
  category?: WebhookEventCategory | 'ALL'
  type?: WebhookEventType | 'ALL'
  status?: WebhookDeliveryStatus | 'ALL'
  search?: string
}): WebhookEvent[] {
  const all = safeReadArray<WebhookEvent>(
    DEV_WEBHOOK_EVENTS_KEY,
    INITIAL_WEBHOOK_EVENTS
  )
  if (!filters) return all

  const q = (filters.search ?? '').trim().toLowerCase()
  return all.filter((e) => {
    if (filters.category && filters.category !== 'ALL' && e.category !== filters.category) {
      return false
    }
    if (filters.type && filters.type !== 'ALL' && e.type !== filters.type) {
      return false
    }
    if (filters.status && filters.status !== 'ALL' && e.deliveryStatus !== filters.status) {
      return false
    }
    if (q) {
      const hit =
        e.id.toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q) ||
        e.relatedRecordId.toLowerCase().includes(q) ||
        e.merchantName.toLowerCase().includes(q)
      if (!hit) return false
    }
    return true
  })
}

export function generateWebhookEvent(input: {
  type: WebhookEventType
  merchantId: string
  merchantName: string
  environment?: DevEnvironment
  relatedRecordId?: string
  payload?: Record<string, unknown>
  source?: WebhookEvent['source']
}): WebhookEvent {
  const meta = WEBHOOK_EVENT_CATALOG.find((c) => c.type === input.type)
  const related = input.relatedRecordId?.trim() || `REC-${Date.now().toString().slice(-5)}`
  const event: WebhookEvent = {
    id: `evt-sim-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    type: input.type,
    category: meta?.category ?? 'Payment',
    merchantId: input.merchantId,
    merchantName: input.merchantName,
    environment: input.environment ?? 'test',
    relatedRecordId: related,
    payload: input.payload ?? {
      event: input.type,
      relatedRecordId: related,
      merchantId: input.merchantId,
      simulated: true,
      generatedAt: new Date().toISOString(),
    },
    deliveryStatus: 'Pending',
    timestamp: new Date().toISOString(),
    source: input.source ?? 'simulator',
    isSimulated: true,
  }
  const existing = getWebhookEvents()
  safeWriteJson(DEV_WEBHOOK_EVENTS_KEY, [event, ...existing].slice(0, 200))
  appendDeveloperAuditLog({
    action: 'WEBHOOK_EVENT_GENERATED',
    resource: event.id,
    description: `Generated simulated event "${event.type}" for ${event.merchantName}.`,
  })
  return event
}

export function updateWebhookEventDeliveryStatus(
  eventId: string,
  deliveryStatus: WebhookDeliveryStatus
): void {
  const existing = getWebhookEvents()
  const idx = existing.findIndex((e) => e.id === eventId)
  if (idx === -1) return
  const next = [...existing]
  next[idx] = { ...next[idx], deliveryStatus }
  safeWriteJson(DEV_WEBHOOK_EVENTS_KEY, next)
}

export function resetWebhookEventsDemoData(): void {
  safeWriteJson(DEV_WEBHOOK_EVENTS_KEY, [...INITIAL_WEBHOOK_EVENTS])
}
