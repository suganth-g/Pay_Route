import type {
  FinancialNotificationEventType,
  FinancialNotificationItem,
  ReconciliationAuditEntry,
} from '../types/reconciliation'
import { INITIAL_RECON_AUDIT_LOGS } from '../data/reconciliationMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'

export const RECON_AUDIT_KEY = 'payroute_recon_audit_v1'
export const FINANCIAL_NOTIFICATIONS_KEY = 'payroute_financial_notifications_v1'

export const SIMULATED_OPERATORS = [
  'Priya Nair (Finance Ops)',
  'Arjun Mehta (Reconciliation Lead)',
  'Sara Kapoor (Settlement Analyst)',
  'Rohan Verma (Risk & Audit)',
] as const

export function getReconAuditLogs(
  moduleFilter?: ReconciliationAuditEntry['module'] | 'ALL'
): ReconciliationAuditEntry[] {
  const all = safeReadArray<ReconciliationAuditEntry>(
    RECON_AUDIT_KEY,
    INITIAL_RECON_AUDIT_LOGS
  )
  if (!moduleFilter || moduleFilter === 'ALL') return all
  return all.filter((entry) => entry.module === moduleFilter)
}

export function appendReconAuditLog(input: {
  action: string
  module: ReconciliationAuditEntry['module']
  actor?: string
  description: string
  relatedRecordId?: string
}): ReconciliationAuditEntry {
  const existing = getReconAuditLogs()
  const entry: ReconciliationAuditEntry = {
    eventId: `AUD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    action: input.action,
    module: input.module,
    actor: input.actor?.trim() || SIMULATED_OPERATORS[1],
    timestamp: new Date().toISOString(),
    description: input.description,
    relatedRecordId: input.relatedRecordId,
  }
  safeWriteJson(RECON_AUDIT_KEY, [entry, ...existing].slice(0, 300))
  return entry
}

export function resetReconAuditLogs(): void {
  safeWriteJson(RECON_AUDIT_KEY, [...INITIAL_RECON_AUDIT_LOGS])
}

export function getFinancialNotifications(): FinancialNotificationItem[] {
  return safeReadArray<FinancialNotificationItem>(
    FINANCIAL_NOTIFICATIONS_KEY,
    []
  )
}

/**
 * Adds a simulated financial notification with deduplication by `dedupeKey`.
 */
export function addFinancialNotification(input: {
  dedupeKey: string
  eventType: FinancialNotificationEventType
  severity: FinancialNotificationItem['severity']
  title: string
  description: string
  path: string
}): FinancialNotificationItem | null {
  const existing = getFinancialNotifications()
  if (existing.some((n) => n.dedupeKey === input.dedupeKey)) {
    return null
  }
  const item: FinancialNotificationItem = {
    id: `fnotif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    dedupeKey: input.dedupeKey,
    eventType: input.eventType,
    severity: input.severity,
    title: input.title,
    description: input.description,
    timestamp: new Date().toISOString(),
    path: input.path,
  }
  safeWriteJson(FINANCIAL_NOTIFICATIONS_KEY, [item, ...existing].slice(0, 50))
  return item
}
