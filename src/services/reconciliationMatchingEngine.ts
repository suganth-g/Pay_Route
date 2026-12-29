import type {
  ReconciliationMatchIssue,
  ReconciliationRecord,
  ReconciliationStatus,
  SimulatedExternalSettlement,
} from '../types/reconciliation'
import type { DemoTransactionForRecon } from '../data/reconciliationMockData'

const MS_PER_DAY = 24 * 60 * 60 * 1000

function dateDiffDays(a: string, b: string): number {
  const ta = new Date(`${a}T00:00:00Z`).getTime()
  const tb = new Date(`${b}T00:00:00Z`).getTime()
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return 0
  return Math.round(Math.abs(tb - ta) / MS_PER_DAY)
}

export interface MatchEngineOutput {
  records: ReconciliationRecord[]
  summary: {
    totalProcessed: number
    matchedCount: number
    partiallyMatchedCount: number
    unmatchedCount: number
    mismatchCount: number
    duplicateCount: number
    accuracyPercent: number
  }
}

/**
 * Pure deterministic matching engine.
 * Matches internal transactions against simulated settlement feed entries using:
 * transactionId, gatewayReferenceId, merchantId, amountMinor, currency, and transactionDate.
 */
export function matchTransactionsToSettlements(
  transactions: DemoTransactionForRecon[],
  settlements: SimulatedExternalSettlement[],
  options?: { maxSettlementDelayDays?: number; runId?: string }
): MatchEngineOutput {
  const maxDelayDays = options?.maxSettlementDelayDays ?? 3
  const runId = options?.runId ?? `RUN-${Date.now().toString(36).toUpperCase()}`
  const nowIso = new Date().toISOString()

  const settlementsByKey = new Map<string, SimulatedExternalSettlement[]>()
  for (const s of settlements) {
    const key = (s.transactionId || s.gatewayReferenceId).toLowerCase()
    const bucket = settlementsByKey.get(key) ?? []
    bucket.push(s)
    settlementsByKey.set(key, bucket)
  }

  const consumedSettlementRefs = new Set<string>()
  const records: ReconciliationRecord[] = []

  for (const tx of transactions) {
    if (tx.txStatus === 'FAILED') {
      continue
    }

    const candidates =
      settlementsByKey.get(tx.id.toLowerCase()) ??
      settlementsByKey.get(tx.gatewayReferenceId.toLowerCase()) ??
      []

    if (candidates.length === 0) {
      records.push({
        id: `REC-${tx.id.replace(/[^0-9A-Z]/gi, '').slice(-6) || tx.id}`,
        transactionId: tx.id,
        gatewayReferenceId: tx.gatewayReferenceId,
        merchantId: tx.merchantId,
        merchantName: tx.merchantName,
        gateway: tx.gateway,
        transactionAmountMinor: tx.amountMinor,
        settlementAmountMinor: 0,
        differenceMinor: -tx.amountMinor,
        feeMinor: 0,
        currency: tx.currency,
        transactionDate: tx.transactionDate,
        settlementDate: null,
        status: 'Unmatched',
        issueType: 'MISSING_SETTLEMENT',
        txStatus: tx.txStatus,
        refundedAmountMinor: tx.refundedAmountMinor,
        matchConfidence: 0,
        notes: [`No settlement record found for ${tx.id} on ${tx.gateway}.`],
        lastRunId: runId,
        updatedAt: nowIso,
        isSimulated: true,
      })
      continue
    }

    for (const c of candidates) {
      consumedSettlementRefs.add(c.settlementRef)
    }

    const primary = candidates[0]
    let status: ReconciliationStatus = 'Matched'
    let issueType: ReconciliationMatchIssue = 'EXACT_MATCH'
    let confidence = 100
    const notes: string[] = []
    let differenceMinor = primary.amountMinor - tx.amountMinor

    if (candidates.length > 1) {
      status = 'Duplicate'
      issueType = 'DUPLICATE_SETTLEMENT'
      confidence = 60
      differenceMinor =
        candidates.reduce((sum, s) => sum + s.amountMinor, 0) - tx.amountMinor
      notes.push(
        `Duplicate settlement entries detected: ${candidates.map((c) => c.settlementRef).join(', ')}.`
      )
    } else if (primary.currency !== tx.currency) {
      status = 'Mismatch'
      issueType = 'CURRENCY_MISMATCH'
      confidence = 65
      notes.push(
        `Currency mismatch: transaction is ${tx.currency}, settlement is ${primary.currency}.`
      )
    } else {
      const expectedAfterRefund = tx.amountMinor - tx.refundedAmountMinor
      if (tx.refundedAmountMinor > 0 && primary.amountMinor === expectedAfterRefund) {
        status = 'Partially Matched'
        issueType = 'EXACT_MATCH'
        confidence = 95
        notes.push(
          `Refund deduction of ${(tx.refundedAmountMinor / 100).toFixed(2)} ${tx.currency} matched expected settlement.`
        )
      } else if (primary.amountMinor !== tx.amountMinor) {
        status = 'Mismatch'
        issueType = 'AMOUNT_MISMATCH'
        confidence = 78
        notes.push(
          `Amount mismatch: expected ${(tx.amountMinor / 100).toFixed(2)} ${tx.currency}, settled ${(primary.amountMinor / 100).toFixed(2)}.`
        )
      } else if (dateDiffDays(tx.transactionDate, primary.settlementDate) > maxDelayDays) {
        status = 'Under Review'
        issueType = 'DATE_DISCREPANCY'
        confidence = 82
        notes.push(
          `Settlement date ${primary.settlementDate} exceeds ${maxDelayDays}-day SLA from ${tx.transactionDate}.`
        )
      } else {
        notes.push('Exact match on transaction ID, amount, currency, and settlement window.')
      }
    }

    records.push({
      id: `REC-${tx.id.replace(/[^0-9A-Z]/gi, '').slice(-6) || tx.id}`,
      transactionId: tx.id,
      gatewayReferenceId: tx.gatewayReferenceId,
      settlementRef: primary.settlementRef,
      merchantId: tx.merchantId,
      merchantName: tx.merchantName,
      gateway: tx.gateway,
      transactionAmountMinor: tx.amountMinor,
      settlementAmountMinor: primary.amountMinor,
      differenceMinor,
      feeMinor: primary.feeMinor,
      currency: tx.currency,
      settlementCurrency: primary.currency,
      transactionDate: tx.transactionDate,
      settlementDate: primary.settlementDate,
      status,
      issueType,
      txStatus: tx.txStatus,
      refundedAmountMinor: tx.refundedAmountMinor,
      matchConfidence: confidence,
      notes,
      lastRunId: runId,
      updatedAt: nowIso,
      isSimulated: true,
    })
  }

  // Detect settlements missing an internal transaction record
  for (const s of settlements) {
    if (consumedSettlementRefs.has(s.settlementRef)) continue
    records.push({
      id: `REC-${s.settlementRef.replace(/[^0-9A-Z]/gi, '').slice(-6) || s.settlementRef}`,
      transactionId: s.transactionId ?? `MISSING-${s.settlementRef}`,
      gatewayReferenceId: s.gatewayReferenceId,
      settlementRef: s.settlementRef,
      merchantId: s.merchantId,
      merchantName: s.merchantName,
      gateway: s.gateway,
      transactionAmountMinor: 0,
      settlementAmountMinor: s.amountMinor,
      differenceMinor: s.amountMinor,
      feeMinor: s.feeMinor,
      currency: s.currency,
      settlementCurrency: s.currency,
      transactionDate: s.settlementDate,
      settlementDate: s.settlementDate,
      status: 'Unmatched',
      issueType: 'MISSING_TRANSACTION',
      txStatus: 'MISSING',
      refundedAmountMinor: 0,
      matchConfidence: 0,
      notes: [`Settlement ${s.settlementRef} has no matching internal transaction record.`],
      lastRunId: runId,
      updatedAt: nowIso,
      isSimulated: true,
    })
  }

  const matchedCount = records.filter((r) => r.status === 'Matched' || r.status === 'Resolved').length
  const partiallyMatchedCount = records.filter((r) => r.status === 'Partially Matched').length
  const unmatchedCount = records.filter((r) => r.status === 'Unmatched').length
  const mismatchCount = records.filter((r) => r.status === 'Mismatch').length
  const duplicateCount = records.filter((r) => r.status === 'Duplicate').length
  const totalProcessed = records.length
  const accuracyPercent =
    totalProcessed > 0
      ? Number((((matchedCount + partiallyMatchedCount) / totalProcessed) * 100).toFixed(1))
      : 0

  return {
    records,
    summary: {
      totalProcessed,
      matchedCount,
      partiallyMatchedCount,
      unmatchedCount,
      mismatchCount,
      duplicateCount,
      accuracyPercent,
    },
  }
}
