import type { CurrencyCode } from '../types'
import type { SettlementBatch, SettlementBatchStatus } from '../types/settlement'
import { INITIAL_SETTLEMENT_BATCHES } from '../data/reconciliationMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { getSettlements } from './settlementService'
import {
  addFinancialNotification,
  appendReconAuditLog,
  SIMULATED_OPERATORS,
} from './reconciliationAuditService'

export const SETTLEMENT_BATCHES_KEY = 'payroute_settlement_batches_v1'

export function getSettlementBatches(): SettlementBatch[] {
  return safeReadArray<SettlementBatch>(
    SETTLEMENT_BATCHES_KEY,
    INITIAL_SETTLEMENT_BATCHES
  )
}

export function saveSettlementBatches(list: SettlementBatch[]): void {
  safeWriteJson(SETTLEMENT_BATCHES_KEY, list)
}

export function createSettlementBatch(input: {
  name: string
  groupBy: SettlementBatch['groupBy']
  groupValue: string
  scheduledDate: string
  currency: CurrencyCode
  transactionIds: string[]
  actor?: string
}): { success: boolean; error?: string; batch?: SettlementBatch } {
  if (!input.name.trim()) {
    return { success: false, error: 'Batch name is required.' }
  }
  if (!input.scheduledDate.trim()) {
    return { success: false, error: 'Scheduled date is required.' }
  }
  if (input.transactionIds.length === 0) {
    return { success: false, error: 'Select at least one eligible transaction.' }
  }

  const allSettlements = getSettlements()
  const selected = allSettlements.filter((s) =>
    input.transactionIds.includes(s.transactionId)
  )
  const grossTotalMinor = selected.reduce((sum, s) => sum + s.grossAmountMinor, 0)
  const netTotalMinor = selected.reduce((sum, s) => sum + s.netSettlementMinor, 0)
  const deductionsTotalMinor = Math.max(0, grossTotalMinor - netTotalMinor)

  const nowIso = new Date().toISOString()
  const batch: SettlementBatch = {
    id: `BAT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
    name: input.name.trim(),
    groupBy: input.groupBy,
    groupValue: input.groupValue.trim() || 'All',
    scheduledDate: input.scheduledDate,
    currency: input.currency,
    status: 'Draft',
    transactionIds: [...input.transactionIds],
    recordCount: input.transactionIds.length,
    grossTotalMinor,
    deductionsTotalMinor,
    netTotalMinor,
    failedCount: 0,
    validationErrors: [],
    createdBy: input.actor || SIMULATED_OPERATORS[2],
    createdAt: nowIso,
    updatedAt: nowIso,
    isSimulated: true,
  }

  saveSettlementBatches([batch, ...getSettlementBatches()])
  appendReconAuditLog({
    action: 'BATCH_CREATED',
    module: 'Batches',
    actor: batch.createdBy,
    description: `Created settlement batch ${batch.id} (${batch.recordCount} transactions).`,
    relatedRecordId: batch.id,
  })
  addFinancialNotification({
    dedupeKey: `batch-sched-${batch.id}`,
    eventType: 'SETTLEMENT_SCHEDULED',
    severity: 'info',
    title: `Settlement Batch Scheduled: ${batch.id}`,
    description: `${batch.name} scheduled for ${batch.scheduledDate}.`,
    path: '/settlements/batches',
  })

  return { success: true, batch }
}

export function validateSettlementBatch(
  batchId: string,
  actor = SIMULATED_OPERATORS[2]
): SettlementBatch | null {
  const existing = getSettlementBatches()
  const idx = existing.findIndex((b) => b.id === batchId)
  if (idx === -1) return null

  const batch = existing[idx]
  const settlements = getSettlements()
  const errors: string[] = []

  if (batch.transactionIds.length === 0) {
    errors.push('Batch contains no transactions.')
  }
  for (const txId of batch.transactionIds) {
    const rec = settlements.find((s) => s.transactionId === txId)
    if (!rec) {
      errors.push(`${txId} has no calculated settlement record.`)
    } else if (rec.status === 'On Hold' || rec.status === 'Cancelled') {
      errors.push(`${txId} is currently ${rec.status}.`)
    }
  }

  const nextStatus: SettlementBatchStatus =
    errors.length === 0 ? 'Ready' : 'Draft'

  const updated: SettlementBatch = {
    ...batch,
    status: nextStatus,
    validationErrors: errors,
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  saveSettlementBatches(next)

  appendReconAuditLog({
    action: 'BATCH_VALIDATED',
    module: 'Batches',
    actor,
    description:
      errors.length === 0
        ? `Batch ${batchId} validated and marked Ready.`
        : `Batch ${batchId} validation flagged ${errors.length} issue(s).`,
    relatedRecordId: batchId,
  })
  return updated
}

export function processSettlementBatch(
  batchId: string,
  options?: { simulateFailure?: boolean; actor?: string }
): SettlementBatch | null {
  const existing = getSettlementBatches()
  const idx = existing.findIndex((b) => b.id === batchId)
  if (idx === -1) return null

  const batch = existing[idx]
  const nowIso = new Date().toISOString()
  const simulateFailure = Boolean(options?.simulateFailure)
  const failedCount = simulateFailure ? 1 : 0
  const nextStatus: SettlementBatchStatus = simulateFailure
    ? batch.recordCount > 1
      ? 'Partially Completed'
      : 'Failed'
    : 'Completed'

  const updated: SettlementBatch = {
    ...batch,
    status: nextStatus,
    failedCount,
    processedAt: nowIso,
    updatedAt: nowIso,
    validationErrors: simulateFailure
      ? ['Simulated transient gateway cutoff error on 1 record.']
      : [],
  }
  const next = [...existing]
  next[idx] = updated
  saveSettlementBatches(next)

  appendReconAuditLog({
    action: 'BATCH_PROCESSED',
    module: 'Batches',
    actor: options?.actor || SIMULATED_OPERATORS[2],
    description: `Simulated batch processing for ${batchId}: ${nextStatus}.`,
    relatedRecordId: batchId,
  })

  if (nextStatus === 'Failed' || nextStatus === 'Partially Completed') {
    addFinancialNotification({
      dedupeKey: `batch-fail-${batchId}-${failedCount}`,
      eventType: 'BATCH_FAILED',
      severity: 'danger',
      title: `Batch ${nextStatus}: ${batchId}`,
      description: `${batch.name} completed with ${failedCount} simulated failure(s).`,
      path: '/settlements/batches',
    })
  }
  return updated
}

export function cancelSettlementBatch(
  batchId: string,
  actor = SIMULATED_OPERATORS[2]
): { success: boolean; error?: string; batch?: SettlementBatch } {
  const existing = getSettlementBatches()
  const idx = existing.findIndex((b) => b.id === batchId)
  if (idx === -1) return { success: false, error: 'Batch not found.' }
  const batch = existing[idx]
  if (batch.status === 'Completed' || batch.status === 'Cancelled') {
    return {
      success: false,
      error: `Cannot cancel a batch in "${batch.status}" status.`,
    }
  }
  const updated: SettlementBatch = {
    ...batch,
    status: 'Cancelled',
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  saveSettlementBatches(next)

  appendReconAuditLog({
    action: 'BATCH_CANCELLED',
    module: 'Batches',
    actor,
    description: `Cancelled settlement batch ${batchId}.`,
    relatedRecordId: batchId,
  })
  return { success: true, batch: updated }
}

export function resetSettlementBatchesDemoData(): void {
  safeWriteJson(SETTLEMENT_BATCHES_KEY, [...INITIAL_SETTLEMENT_BATCHES])
}
