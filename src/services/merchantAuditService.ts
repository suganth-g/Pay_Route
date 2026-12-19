import type {
  MerchantAuditEntry,
  MerchantAuditEventType,
  MerchantNotificationItem,
} from '../types'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'

const AUDIT_STORAGE_KEY = 'payroute_merchant_audit_v1'
const MERCHANT_NOTIF_KEY = 'payroute_merchant_notifications_v1'

const INITIAL_AUDIT_LOGS: MerchantAuditEntry[] = []

const INITIAL_MERCHANT_NOTIFICATIONS: MerchantNotificationItem[] = []

export function getMerchantAuditLogs(merchantId?: string): MerchantAuditEntry[] {
  const logs = safeReadArray<MerchantAuditEntry>(
    AUDIT_STORAGE_KEY,
    INITIAL_AUDIT_LOGS
  )
  const sorted = [...logs].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  )
  if (!merchantId || merchantId === 'ALL') return sorted
  return sorted.filter((l) => l.merchantId === merchantId)
}

export function appendMerchantAuditLog(entry: {
  merchantId: string
  merchantName: string
  eventType: MerchantAuditEventType
  description: string
  previousValue?: string
  newValue?: string
  actor?: string
}): MerchantAuditEntry {
  const existing = safeReadArray<MerchantAuditEntry>(
    AUDIT_STORAGE_KEY,
    INITIAL_AUDIT_LOGS
  )
  const nextEntry: MerchantAuditEntry = {
    eventId: `AUD-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`,
    merchantId: entry.merchantId,
    merchantName: entry.merchantName,
    eventType: entry.eventType,
    description: entry.description,
    previousValue: entry.previousValue,
    newValue: entry.newValue,
    timestamp: new Date().toISOString(),
    actor: entry.actor ?? 'Admin (Simulated)',
  }
  // Append-only chronological record stored newest-first
  safeWriteJson(AUDIT_STORAGE_KEY, [nextEntry, ...existing])
  return nextEntry
}

export function getMerchantNotifications(): MerchantNotificationItem[] {
  return safeReadArray<MerchantNotificationItem>(
    MERCHANT_NOTIF_KEY,
    INITIAL_MERCHANT_NOTIFICATIONS
  )
}

export function addMerchantNotification(
  notif: Omit<MerchantNotificationItem, 'id' | 'timestamp'>
): MerchantNotificationItem {
  const existing = getMerchantNotifications()
  const item: MerchantNotificationItem = {
    ...notif,
    id: `mnotif-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 5)}`,
    timestamp: new Date().toISOString(),
  }
  safeWriteJson(MERCHANT_NOTIF_KEY, [item, ...existing].slice(0, 30))
  return item
}
