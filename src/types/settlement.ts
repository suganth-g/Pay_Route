import type { CurrencyCode } from './index'

export type SettlementLifecycleStage =
  | 'Transaction Captured'
  | 'Payment Confirmed'
  | 'Settlement Calculated'
  | 'Settlement Scheduled'
  | 'Settlement Processing'
  | 'Settlement Completed'

export type SettlementStatus =
  | 'Pending'
  | 'Scheduled'
  | 'Processing'
  | 'Completed'
  | 'On Hold'
  | 'Delayed'
  | 'Failed'
  | 'Cancelled'
  | 'Reversed'

export interface FeeConfig {
  gatewayFeePercent: number
  gatewayFeeFixedMinor: number
  platformFeePercent: number
  platformFeeFixedMinor: number
  otherDeductionMinor: number
  roundingMode: 'nearest' | 'floor' | 'ceil'
}

export interface SettlementCalculationBreakdown {
  currency: CurrencyCode
  grossAmountMinor: number
  refundAmountMinor: number
  gatewayFeeMinor: number
  platformFeeMinor: number
  otherDeductionMinor: number
  totalDeductionsMinor: number
  netSettlementMinor: number
  roundingAdjustmentMinor: number
  explanation: string
  appliedConfig: FeeConfig
}

export interface SettlementTimelineEvent {
  stage: SettlementLifecycleStage | SettlementStatus
  timestamp: string
  detail: string
}

export interface SettlementRecord {
  id: string
  batchId?: string
  transactionId: string
  merchantId: string
  merchantName: string
  gateway: string
  currency: CurrencyCode
  grossAmountMinor: number
  refundAmountMinor: number
  gatewayFeeMinor: number
  platformFeeMinor: number
  otherDeductionMinor: number
  netSettlementMinor: number
  breakdown: SettlementCalculationBreakdown
  lifecycleStage: SettlementLifecycleStage
  status: SettlementStatus
  scheduledDate: string // YYYY-MM-DD
  settledDate: string | null // YYYY-MM-DD
  settlementDelayHours: number
  timeline: SettlementTimelineEvent[]
  createdAt: string
  updatedAt: string
  isSimulated: true
}

export type SettlementBatchStatus =
  | 'Draft'
  | 'Validating'
  | 'Ready'
  | 'Processing'
  | 'Completed'
  | 'Partially Completed'
  | 'Failed'
  | 'Cancelled'

export interface SettlementBatch {
  id: string
  name: string
  groupBy: 'merchant' | 'gateway' | 'date'
  groupValue: string
  scheduledDate: string
  currency: CurrencyCode
  status: SettlementBatchStatus
  transactionIds: string[]
  recordCount: number
  grossTotalMinor: number
  deductionsTotalMinor: number
  netTotalMinor: number
  failedCount: number
  validationErrors: string[]
  createdBy: string
  createdAt: string
  updatedAt: string
  processedAt?: string
  isSimulated: true
}

export type SettlementSchedule = 'Daily' | 'Weekly' | 'Custom'

export interface MerchantSettlementConfig {
  merchantId: string
  merchantName: string
  schedule: SettlementSchedule
  customCycleDays: number
  minThresholdMinor: number
  settlementDelayDays: number
  currencies: CurrencyCode[]
  defaultCurrency: CurrencyCode
  feeConfig: FeeConfig
  eligibleForSettlement: boolean
  onHold: boolean
  holdReason?: string
  updatedAt: string
}
