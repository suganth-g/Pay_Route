import type { CurrencyCode, GatewayId } from './index'

export type ReconciliationStatus =
  | 'Matched'
  | 'Partially Matched'
  | 'Unmatched'
  | 'Mismatch'
  | 'Duplicate'
  | 'Under Review'
  | 'Resolved'

export type ReconciliationMatchIssue =
  | 'EXACT_MATCH'
  | 'AMOUNT_MISMATCH'
  | 'CURRENCY_MISMATCH'
  | 'DATE_DISCREPANCY'
  | 'MISSING_SETTLEMENT'
  | 'MISSING_TRANSACTION'
  | 'DUPLICATE_SETTLEMENT'

export interface SimulatedExternalSettlement {
  settlementRef: string
  transactionId?: string
  gatewayReferenceId: string
  merchantId: string
  merchantName: string
  gateway: GatewayId | string
  amountMinor: number
  feeMinor: number
  currency: CurrencyCode
  settlementDate: string // YYYY-MM-DD
}

export interface ReconciliationRecord {
  id: string
  transactionId: string
  gatewayReferenceId: string
  settlementRef?: string
  merchantId: string
  merchantName: string
  gateway: string
  transactionAmountMinor: number
  settlementAmountMinor: number
  differenceMinor: number
  feeMinor: number
  currency: CurrencyCode
  settlementCurrency?: CurrencyCode
  transactionDate: string // YYYY-MM-DD
  settlementDate: string | null // YYYY-MM-DD or null
  status: ReconciliationStatus
  issueType: ReconciliationMatchIssue
  txStatus: 'SUCCESS' | 'FAILED' | 'REFUNDED' | 'MISSING'
  refundedAmountMinor: number
  matchConfidence: number // 0-100
  notes: string[]
  resolvedBy?: string
  resolvedAt?: string
  lastRunId?: string
  updatedAt: string
  isSimulated: true
}

export interface ReconciliationRunSummary {
  runId: string
  executedAt: string
  totalProcessed: number
  matchedCount: number
  partiallyMatchedCount: number
  unmatchedCount: number
  mismatchCount: number
  duplicateCount: number
  newDiscrepanciesCreated: number
  accuracyPercent: number
  previewOnly: boolean
}

export type FinancialReportType =
  | 'daily_reconciliation'
  | 'weekly_reconciliation'
  | 'monthly_reconciliation'
  | 'merchant_settlement'
  | 'gateway_settlement'
  | 'discrepancy'
  | 'fee_summary'
  | 'refund_adjustment'

export interface ReconciliationAuditEntry {
  eventId: string
  action: string
  module:
    | 'Reconciliation'
    | 'Discrepancies'
    | 'Settlements'
    | 'Batches'
    | 'Configuration'
    | 'Reports'
  actor: string
  timestamp: string
  description: string
  relatedRecordId?: string
}

export type FinancialNotificationEventType =
  | 'RECON_COMPLETED'
  | 'RECON_FAILED'
  | 'DISCREPANCY_CREATED'
  | 'DISCREPANCY_CRITICAL'
  | 'SETTLEMENT_SCHEDULED'
  | 'SETTLEMENT_COMPLETED'
  | 'SETTLEMENT_DELAYED'
  | 'BATCH_FAILED'

export interface FinancialNotificationItem {
  id: string
  dedupeKey: string
  eventType: FinancialNotificationEventType
  severity: 'info' | 'warning' | 'danger' | 'success'
  title: string
  description: string
  timestamp: string
  path: string
}
