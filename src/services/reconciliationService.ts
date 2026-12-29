import type {
  ReconciliationRecord,
  ReconciliationRunSummary,
  ReconciliationStatus,
} from '../types/reconciliation'
import type { DiscrepancyCategory, DiscrepancySeverity } from '../types/discrepancy'
import {
  DEMO_SETTLEMENT_FEED,
  DEMO_TRANSACTIONS_FOR_RECON,
  INITIAL_RECONCILIATION_RECORDS,
  type DemoTransactionForRecon,
} from '../data/reconciliationMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { getTransactions } from './simulationService'
import { matchTransactionsToSettlements } from './reconciliationMatchingEngine'
import { createDiscrepancy, getDiscrepancies } from './discrepancyService'
import {
  addFinancialNotification,
  appendReconAuditLog,
  SIMULATED_OPERATORS,
} from './reconciliationAuditService'

export const RECON_RECORDS_STORAGE_KEY = 'payroute_recon_records_v1'

export function getReconciliationRecords(): ReconciliationRecord[] {
  return safeReadArray<ReconciliationRecord>(
    RECON_RECORDS_STORAGE_KEY,
    INITIAL_RECONCILIATION_RECORDS
  )
}

export function saveReconciliationRecords(records: ReconciliationRecord[]): void {
  safeWriteJson(RECON_RECORDS_STORAGE_KEY, records)
}

function buildSourceTransactions(): DemoTransactionForRecon[] {
  const live = getTransactions()
  if (live.length === 0) {
    return DEMO_TRANSACTIONS_FOR_RECON
  }
  const liveMapped: DemoTransactionForRecon[] = live.map((t) => ({
    id: t.id,
    gatewayReferenceId: t.referenceId,
    merchantId: t.merchantId,
    merchantName: t.merchantName,
    gateway: t.finalGateway || t.gateway,
    amountMinor: t.amountMinor,
    refundedAmountMinor: t.refundedAmountMinor,
    currency: t.currency,
    transactionDate: t.createdAt.slice(0, 10),
    txStatus:
      t.status === 'Payment Failed' || t.status === 'Payment Timeout'
        ? 'FAILED'
        : t.refundedAmountMinor > 0
          ? 'REFUNDED'
          : 'SUCCESS',
  }))
  const liveIds = new Set(liveMapped.map((t) => t.id))
  return [
    ...liveMapped,
    ...DEMO_TRANSACTIONS_FOR_RECON.filter((d) => !liveIds.has(d.id)),
  ]
}

function issueToDiscrepancyMeta(
  issue: ReconciliationRecord['issueType']
): { category: DiscrepancyCategory; severity: DiscrepancySeverity } | null {
  switch (issue) {
    case 'AMOUNT_MISMATCH':
      return { category: 'Amount mismatch', severity: 'High' }
    case 'CURRENCY_MISMATCH':
      return { category: 'Currency mismatch', severity: 'High' }
    case 'DUPLICATE_SETTLEMENT':
      return { category: 'Duplicate settlement', severity: 'Critical' }
    case 'MISSING_SETTLEMENT':
      return { category: 'Missing settlement', severity: 'Medium' }
    case 'MISSING_TRANSACTION':
      return { category: 'Missing transaction', severity: 'High' }
    case 'DATE_DISCREPANCY':
      return { category: 'Settlement delay', severity: 'Low' }
    default:
      return null
  }
}

export function runReconciliation(options?: {
  previewOnly?: boolean
  selectedRecordIds?: string[]
  actor?: string
}): { records: ReconciliationRecord[]; summary: ReconciliationRunSummary } {
  const runId = `RUN-${Date.now().toString(36).toUpperCase()}`
  const sourceTxns = buildSourceTransactions()
  const { records: matchedRecords, summary } = matchTransactionsToSettlements(
    sourceTxns,
    DEMO_SETTLEMENT_FEED,
    { runId }
  )

  const previewOnly = Boolean(options?.previewOnly)
  let newDiscrepanciesCreated = 0

  if (!previewOnly) {
    const existing = getReconciliationRecords()
    const resolvedMap = new Map(
      existing
        .filter((r) => r.status === 'Resolved')
        .map((r) => [r.transactionId, r])
    )
    const selectedSet = options?.selectedRecordIds
      ? new Set(options.selectedRecordIds)
      : null

    const merged = matchedRecords.map((rec) => {
      if (selectedSet && !selectedSet.has(rec.id)) {
        return existing.find((e) => e.id === rec.id) ?? rec
      }
      const prevResolved = resolvedMap.get(rec.transactionId)
      if (prevResolved) {
        return prevResolved
      }
      return rec
    })

    saveReconciliationRecords(merged)

    const existingDiscKeys = new Set(
      getDiscrepancies().map((d) => `${d.transactionId}:${d.category}`)
    )

    for (const rec of merged) {
      if (rec.status === 'Matched' || rec.status === 'Resolved') continue
      const meta = issueToDiscrepancyMeta(rec.issueType)
      if (!meta) continue
      const key = `${rec.transactionId}:${meta.category}`
      if (existingDiscKeys.has(key)) continue
      createDiscrepancy({
        reconciliationId: rec.id,
        transactionId: rec.transactionId,
        settlementRef: rec.settlementRef,
        merchantId: rec.merchantId,
        merchantName: rec.merchantName,
        gateway: rec.gateway,
        category: meta.category,
        severity: meta.severity,
        expectedAmountMinor: rec.transactionAmountMinor,
        actualAmountMinor: rec.settlementAmountMinor,
        currency: rec.currency,
        note: rec.notes[0],
      })
      existingDiscKeys.add(key)
      newDiscrepanciesCreated += 1
    }

    appendReconAuditLog({
      action: selectedSet ? 'RECONCILIATION_PARTIAL_RUN' : 'RECONCILIATION_EXECUTED',
      module: 'Reconciliation',
      actor: options?.actor || SIMULATED_OPERATORS[1],
      description: `Completed reconciliation ${runId}: ${summary.totalProcessed} records (${summary.accuracyPercent}% accuracy, ${newDiscrepanciesCreated} new discrepancies).`,
      relatedRecordId: runId,
    })

    addFinancialNotification({
      dedupeKey: `recon-done-${runId}`,
      eventType: 'RECON_COMPLETED',
      severity: 'success',
      title: `Reconciliation Completed: ${runId}`,
      description: `${summary.matchedCount} matched · ${summary.accuracyPercent}% accuracy.`,
      path: '/reconciliation',
    })

    return {
      records: merged,
      summary: {
        runId,
        executedAt: new Date().toISOString(),
        ...summary,
        newDiscrepanciesCreated,
        previewOnly: false,
      },
    }
  }

  return {
    records: matchedRecords,
    summary: {
      runId,
      executedAt: new Date().toISOString(),
      ...summary,
      newDiscrepanciesCreated: 0,
      previewOnly: true,
    },
  }
}

export function resolveReconciliationRecord(
  recordId: string,
  note: string,
  actor = SIMULATED_OPERATORS[0]
): ReconciliationRecord | null {
  const existing = getReconciliationRecords()
  const idx = existing.findIndex((r) => r.id === recordId)
  if (idx === -1) return null

  const nowIso = new Date().toISOString()
  const updated: ReconciliationRecord = {
    ...existing[idx],
    status: 'Resolved',
    notes: note.trim() ? [...existing[idx].notes, note.trim()] : existing[idx].notes,
    resolvedBy: actor,
    resolvedAt: nowIso,
    updatedAt: nowIso,
  }
  const next = [...existing]
  next[idx] = updated
  saveReconciliationRecords(next)

  appendReconAuditLog({
    action: 'RECONCILIATION_RESOLVED',
    module: 'Reconciliation',
    actor,
    description: `Marked ${recordId} as Resolved.${note.trim() ? ` Note: ${note.trim()}` : ''}`,
    relatedRecordId: recordId,
  })
  return updated
}

export function addReconciliationNote(
  recordId: string,
  note: string,
  actor = SIMULATED_OPERATORS[0]
): ReconciliationRecord | null {
  if (!note.trim()) return null
  const existing = getReconciliationRecords()
  const idx = existing.findIndex((r) => r.id === recordId)
  if (idx === -1) return null

  const updated: ReconciliationRecord = {
    ...existing[idx],
    notes: [...existing[idx].notes, note.trim()],
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  saveReconciliationRecords(next)

  appendReconAuditLog({
    action: 'RECONCILIATION_NOTE_ADDED',
    module: 'Reconciliation',
    actor,
    description: `Added note to ${recordId}.`,
    relatedRecordId: recordId,
  })
  return updated
}

export function updateReconciliationStatus(
  recordId: string,
  status: ReconciliationStatus,
  actor = SIMULATED_OPERATORS[0]
): ReconciliationRecord | null {
  const existing = getReconciliationRecords()
  const idx = existing.findIndex((r) => r.id === recordId)
  if (idx === -1) return null

  const updated: ReconciliationRecord = {
    ...existing[idx],
    status,
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  saveReconciliationRecords(next)

  appendReconAuditLog({
    action: 'RECONCILIATION_STATUS_UPDATED',
    module: 'Reconciliation',
    actor,
    description: `Updated ${recordId} status to ${status}.`,
    relatedRecordId: recordId,
  })
  return updated
}

export function getReconciliationSummary(records = getReconciliationRecords()) {
  const totalTxAmountMinor = records.reduce((s, r) => s + r.transactionAmountMinor, 0)
  const totalRefundedMinor = records.reduce((s, r) => s + r.refundedAmountMinor, 0)
  const totalSettlementAmountMinor = records.reduce(
    (s, r) => s + r.settlementAmountMinor,
    0
  )
  const matchedCount = records.filter(
    (r) => r.status === 'Matched' || r.status === 'Resolved'
  ).length
  const partiallyMatchedCount = records.filter(
    (r) => r.status === 'Partially Matched'
  ).length
  const unmatchedCount = records.filter((r) => r.status === 'Unmatched').length
  const mismatchCount = records.filter((r) => r.status === 'Mismatch').length
  const duplicateCount = records.filter((r) => r.status === 'Duplicate').length
  const underReviewCount = records.filter((r) => r.status === 'Under Review').length
  const pendingReconAmountMinor = records
    .filter((r) => r.status === 'Unmatched' || r.status === 'Under Review')
    .reduce((s, r) => s + r.transactionAmountMinor, 0)

  const successfulPayments = records.filter((r) => r.txStatus !== 'MISSING').length
  const failedPayments = DEMO_TRANSACTIONS_FOR_RECON.filter(
    (t) => t.txStatus === 'FAILED'
  ).length
  const accuracyPercent =
    records.length > 0
      ? Number((((matchedCount + partiallyMatchedCount) / records.length) * 100).toFixed(1))
      : 0

  return {
    totalRecords: records.length,
    totalTxAmountMinor,
    successfulPayments,
    failedPayments,
    totalRefundedMinor,
    totalSettlementAmountMinor,
    pendingReconAmountMinor,
    matchedCount,
    partiallyMatchedCount,
    unmatchedCount,
    mismatchCount,
    duplicateCount,
    underReviewCount,
    accuracyPercent,
  }
}

export function recordsToCsv(records: ReconciliationRecord[]): string {
  const header = [
    'Reconciliation ID',
    'Transaction ID',
    'Merchant',
    'Gateway',
    'Transaction Amount',
    'Settlement Amount',
    'Difference',
    'Currency',
    'Transaction Date',
    'Settlement Date',
    'Status',
  ]
  const rows = records.map((r) => [
    r.id,
    r.transactionId,
    `"${r.merchantName.replace(/"/g, '""')}"`,
    `"${r.gateway.replace(/"/g, '""')}"`,
    (r.transactionAmountMinor / 100).toFixed(2),
    (r.settlementAmountMinor / 100).toFixed(2),
    (r.differenceMinor / 100).toFixed(2),
    r.currency,
    r.transactionDate,
    r.settlementDate ?? '',
    r.status,
  ])
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
}

export function resetReconciliationDemoData(): void {
  safeWriteJson(RECON_RECORDS_STORAGE_KEY, [...INITIAL_RECONCILIATION_RECORDS])
}
