import type { CurrencyCode } from './index'

export type DiscrepancyCategory =
  | 'Amount mismatch'
  | 'Missing settlement'
  | 'Missing transaction'
  | 'Duplicate transaction'
  | 'Duplicate settlement'
  | 'Currency mismatch'
  | 'Incorrect settlement fee'
  | 'Settlement delay'
  | 'Refund mismatch'

export type DiscrepancySeverity = 'Low' | 'Medium' | 'High' | 'Critical'

export type DiscrepancyStatus =
  | 'Open'
  | 'Assigned'
  | 'Investigating'
  | 'Escalated'
  | 'Resolved'
  | 'Closed'

export interface DiscrepancyAuditEvent {
  id: string
  action: string
  actor: string
  timestamp: string
  detail: string
}

export interface DiscrepancyRecord {
  id: string
  reconciliationId?: string
  transactionId: string
  settlementRef?: string
  merchantId: string
  merchantName: string
  gateway: string
  category: DiscrepancyCategory
  severity: DiscrepancySeverity
  status: DiscrepancyStatus
  expectedAmountMinor: number
  actualAmountMinor: number
  differenceMinor: number
  currency: CurrencyCode
  assignedTo: string | null
  notes: string[]
  evidenceRefs: string[]
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  auditHistory: DiscrepancyAuditEvent[]
  isSimulated: true
}
