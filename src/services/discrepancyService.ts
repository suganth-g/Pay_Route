import type {
  DiscrepancyCategory,
  DiscrepancyRecord,
  DiscrepancySeverity,
  DiscrepancyStatus,
} from '../types/discrepancy'
import { INITIAL_DISCREPANCIES } from '../data/reconciliationMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import {
  addFinancialNotification,
  appendReconAuditLog,
  SIMULATED_OPERATORS,
} from './reconciliationAuditService'

export const DISCREPANCIES_STORAGE_KEY = 'payroute_recon_discrepancies_v1'

export function getDiscrepancies(filters?: {
  status?: DiscrepancyStatus | 'ALL'
  severity?: DiscrepancySeverity | 'ALL'
  category?: DiscrepancyCategory | 'ALL'
  search?: string
}): DiscrepancyRecord[] {
  const all = safeReadArray<DiscrepancyRecord>(
    DISCREPANCIES_STORAGE_KEY,
    INITIAL_DISCREPANCIES
  )
  if (!filters) return all

  const q = (filters.search ?? '').trim().toLowerCase()
  return all.filter((d) => {
    if (filters.status && filters.status !== 'ALL' && d.status !== filters.status) {
      return false
    }
    if (filters.severity && filters.severity !== 'ALL' && d.severity !== filters.severity) {
      return false
    }
    if (filters.category && filters.category !== 'ALL' && d.category !== filters.category) {
      return false
    }
    if (q) {
      const hit =
        d.id.toLowerCase().includes(q) ||
        d.transactionId.toLowerCase().includes(q) ||
        d.merchantName.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        (d.assignedTo ?? '').toLowerCase().includes(q)
      if (!hit) return false
    }
    return true
  })
}

export function saveDiscrepancies(list: DiscrepancyRecord[]): void {
  safeWriteJson(DISCREPANCIES_STORAGE_KEY, list)
}

export function createDiscrepancy(input: {
  reconciliationId?: string
  transactionId: string
  settlementRef?: string
  merchantId: string
  merchantName: string
  gateway: string
  category: DiscrepancyCategory
  severity: DiscrepancySeverity
  expectedAmountMinor: number
  actualAmountMinor: number
  currency: DiscrepancyRecord['currency']
  note?: string
}): DiscrepancyRecord {
  const existing = getDiscrepancies()
  const nowIso = new Date().toISOString()
  const differenceMinor = input.actualAmountMinor - input.expectedAmountMinor
  const record: DiscrepancyRecord = {
    id: `DISC-${Math.floor(3100 + Math.random() * 6800)}`,
    reconciliationId: input.reconciliationId,
    transactionId: input.transactionId,
    settlementRef: input.settlementRef,
    merchantId: input.merchantId,
    merchantName: input.merchantName,
    gateway: input.gateway,
    category: input.category,
    severity: input.severity,
    status: 'Open',
    expectedAmountMinor: input.expectedAmountMinor,
    actualAmountMinor: input.actualAmountMinor,
    differenceMinor,
    currency: input.currency,
    assignedTo: null,
    notes: input.note ? [input.note] : [],
    evidenceRefs: [],
    createdAt: nowIso,
    updatedAt: nowIso,
    auditHistory: [
      {
        id: `dh-${Date.now().toString(36)}`,
        action: 'Created',
        actor: 'Reconciliation Engine',
        timestamp: nowIso,
        detail: `${input.category} (${input.severity}) logged for ${input.transactionId}.`,
      },
    ],
    isSimulated: true,
  }
  saveDiscrepancies([record, ...existing])
  appendReconAuditLog({
    action: 'DISCREPANCY_CREATED',
    module: 'Discrepancies',
    actor: 'Reconciliation Engine',
    description: `Created ${input.severity} discrepancy ${record.id} (${input.category}) for ${input.transactionId}.`,
    relatedRecordId: record.id,
  })
  addFinancialNotification({
    dedupeKey: `disc-new-${input.reconciliationId ?? input.transactionId}-${input.category}`,
    eventType:
      input.severity === 'Critical' ? 'DISCREPANCY_CRITICAL' : 'DISCREPANCY_CREATED',
    severity: input.severity === 'Critical' ? 'danger' : 'warning',
    title:
      input.severity === 'Critical'
        ? `Critical Discrepancy: ${record.id}`
        : `New Discrepancy: ${record.id}`,
    description: `${input.category} on ${input.transactionId} (${input.merchantName}).`,
    path: '/reconciliation/discrepancies',
  })
  return record
}

export function updateDiscrepancy(
  id: string,
  updater: {
    status?: DiscrepancyStatus
    severity?: DiscrepancySeverity
    assignedTo?: string | null
    note?: string
    evidenceRef?: string
    actor?: string
    detail?: string
  }
): DiscrepancyRecord | null {
  const existing = getDiscrepancies()
  const idx = existing.findIndex((d) => d.id === id)
  if (idx === -1) return null

  const current = existing[idx]
  const nowIso = new Date().toISOString()
  const actor = updater.actor || SIMULATED_OPERATORS[0]
  const nextStatus = updater.status ?? current.status
  const notes = updater.note?.trim()
    ? [...current.notes, updater.note.trim()]
    : current.notes
  const evidenceRefs = updater.evidenceRef?.trim()
    ? [...current.evidenceRefs, updater.evidenceRef.trim()]
    : current.evidenceRefs

  const actionLabel = updater.status
    ? `Status → ${updater.status}`
    : updater.assignedTo !== undefined
      ? `Assigned → ${updater.assignedTo || 'Unassigned'}`
      : updater.evidenceRef
        ? 'Evidence Attached'
        : 'Note Added'

  const updated: DiscrepancyRecord = {
    ...current,
    status: nextStatus,
    severity: updater.severity ?? current.severity,
    assignedTo: updater.assignedTo !== undefined ? updater.assignedTo : current.assignedTo,
    notes,
    evidenceRefs,
    updatedAt: nowIso,
    resolvedAt:
      nextStatus === 'Resolved' || nextStatus === 'Closed'
        ? current.resolvedAt ?? nowIso
        : current.resolvedAt,
    auditHistory: [
      ...current.auditHistory,
      {
        id: `dh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        action: actionLabel,
        actor,
        timestamp: nowIso,
        detail:
          updater.detail ||
          updater.note?.trim() ||
          updater.evidenceRef?.trim() ||
          `${actionLabel} by ${actor}.`,
      },
    ],
  }

  const next = [...existing]
  next[idx] = updated
  saveDiscrepancies(next)

  appendReconAuditLog({
    action: `DISCREPANCY_${actionLabel.replace(/[^A-Z0-9]+/gi, '_').toUpperCase()}`,
    module: 'Discrepancies',
    actor,
    description: `${id}: ${updater.detail || actionLabel}.`,
    relatedRecordId: id,
  })
  return updated
}

export function resetDiscrepanciesDemoData(): void {
  safeWriteJson(DISCREPANCIES_STORAGE_KEY, [...INITIAL_DISCREPANCIES])
}
