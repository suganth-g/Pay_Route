import type {
  WebhookDelivery,
  WebhookDeliveryStatus,
} from '../types/developer'
import { INITIAL_WEBHOOK_DELIVERIES } from '../data/developerMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { getWebhookEndpoints } from './webhookService'
import {
  getWebhookEvents,
  updateWebhookEventDeliveryStatus,
} from './webhookEventService'
import {
  buildRetryAttempt,
  canRetryDelivery,
} from './webhookRetryService'
import { appendDeveloperAuditLog } from './developerAuditService'

export const DEV_DELIVERIES_KEY = 'payroute_dev_webhook_deliveries_v1'

export function getWebhookDeliveries(): WebhookDelivery[] {
  return safeReadArray<WebhookDelivery>(
    DEV_DELIVERIES_KEY,
    INITIAL_WEBHOOK_DELIVERIES
  )
}

export function saveWebhookDeliveries(list: WebhookDelivery[]): void {
  safeWriteJson(DEV_DELIVERIES_KEY, list)
}

export function simulateWebhookDelivery(params: {
  eventId: string
  endpointId: string
  outcome: 'Success' | 'Failed' | 'Timeout'
}): { success: boolean; error?: string; delivery?: WebhookDelivery } {
  const event = getWebhookEvents().find((e) => e.id === params.eventId)
  if (!event) return { success: false, error: 'Webhook event not found.' }
  const endpoint = getWebhookEndpoints().find((e) => e.id === params.endpointId)
  if (!endpoint) return { success: false, error: 'Webhook endpoint not found.' }
  if (endpoint.status === 'Disabled') {
    return { success: false, error: 'Target webhook endpoint is currently disabled.' }
  }

  const attempt = buildRetryAttempt({
    attemptNumber: 1,
    baseIntervalSec: endpoint.retryIntervalSec,
    outcome: params.outcome,
    timeoutMs: endpoint.timeoutMs,
  })
  const status: WebhookDeliveryStatus =
    params.outcome === 'Success'
      ? 'Delivered'
      : canRetryDelivery(1, endpoint.maxRetryAttempts)
        ? 'Retrying'
        : 'Failed'

  const nowIso = new Date().toISOString()
  const delivery: WebhookDelivery = {
    id: `del-sim-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    eventId: event.id,
    eventType: event.type,
    endpointId: endpoint.id,
    endpointUrl: endpoint.url,
    environment: endpoint.environment,
    status,
    maxAttempts: endpoint.maxRetryAttempts,
    retryIntervalSec: endpoint.retryIntervalSec,
    attempts: [attempt],
    payload: event.payload,
    lastResponseStatus: attempt.httpStatus,
    lastResponseMessage: attempt.responseMessage,
    createdAt: nowIso,
    updatedAt: nowIso,
    isSimulated: true,
  }

  saveWebhookDeliveries([delivery, ...getWebhookDeliveries()].slice(0, 200))
  updateWebhookEventDeliveryStatus(event.id, status)
  appendDeveloperAuditLog({
    action: 'WEBHOOK_DELIVERY_SIMULATED',
    resource: delivery.id,
    description: `Simulated delivery of ${event.type} → ${endpoint.url}: ${status} (${attempt.httpStatus}).`,
  })
  return { success: true, delivery }
}

export function retryWebhookDelivery(
  deliveryId: string,
  outcome: 'Success' | 'Failed' | 'Timeout',
  forceManual = false
): { success: boolean; error?: string; delivery?: WebhookDelivery } {
  const all = getWebhookDeliveries()
  const idx = all.findIndex((d) => d.id === deliveryId)
  if (idx === -1) return { success: false, error: 'Delivery record not found.' }

  const current = all[idx]
  if (current.status === 'Delivered' || current.status === 'Cancelled') {
    return {
      success: false,
      error: `Cannot retry a delivery in "${current.status}" status.`,
    }
  }
  if (!forceManual && !canRetryDelivery(current.attempts.length, current.maxAttempts)) {
    return {
      success: false,
      error: 'Maximum automatic retry attempts exhausted. Trigger manual retry.',
    }
  }

  const nextAttemptNumber = current.attempts.length + 1
  const attempt = buildRetryAttempt({
    attemptNumber: nextAttemptNumber,
    baseIntervalSec: current.retryIntervalSec,
    outcome,
    timeoutMs: 4000,
  })
  const exhausted = nextAttemptNumber >= current.maxAttempts && outcome !== 'Success'
  const status: WebhookDeliveryStatus =
    outcome === 'Success' ? 'Delivered' : exhausted ? 'Failed' : 'Retrying'

  const updated: WebhookDelivery = {
    ...current,
    status,
    attempts: [...current.attempts, attempt],
    lastResponseStatus: attempt.httpStatus,
    lastResponseMessage: exhausted
      ? 'Retries exhausted — manual intervention required.'
      : attempt.responseMessage,
    updatedAt: new Date().toISOString(),
  }

  const next = [...all]
  next[idx] = updated
  saveWebhookDeliveries(next)
  updateWebhookEventDeliveryStatus(updated.eventId, status)
  appendDeveloperAuditLog({
    action: forceManual ? 'WEBHOOK_MANUAL_RETRY' : 'WEBHOOK_RETRY_SIMULATED',
    resource: deliveryId,
    description: `Attempt #${nextAttemptNumber} (${outcome}) → ${status}.`,
  })
  return { success: true, delivery: updated }
}

export function cancelWebhookDelivery(
  deliveryId: string
): { success: boolean; error?: string; delivery?: WebhookDelivery } {
  const all = getWebhookDeliveries()
  const idx = all.findIndex((d) => d.id === deliveryId)
  if (idx === -1) return { success: false, error: 'Delivery not found.' }
  const current = all[idx]
  if (current.status !== 'Queued' && current.status !== 'Pending' && current.status !== 'Retrying') {
    return {
      success: false,
      error: `Only Queued, Pending, or Retrying deliveries can be cancelled.`,
    }
  }
  const updated: WebhookDelivery = {
    ...current,
    status: 'Cancelled',
    lastResponseMessage: 'Cancelled by operator before completion.',
    updatedAt: new Date().toISOString(),
  }
  const next = [...all]
  next[idx] = updated
  saveWebhookDeliveries(next)
  updateWebhookEventDeliveryStatus(updated.eventId, 'Cancelled')
  appendDeveloperAuditLog({
    action: 'WEBHOOK_DELIVERY_CANCELLED',
    resource: deliveryId,
    description: `Cancelled queued/retrying delivery ${deliveryId}.`,
  })
  return { success: true, delivery: updated }
}

export function resetDeliveriesDemoData(): void {
  safeWriteJson(DEV_DELIVERIES_KEY, [...INITIAL_WEBHOOK_DELIVERIES])
}
