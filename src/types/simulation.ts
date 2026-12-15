import type { GatewayId } from './index'
import type { SupportedCurrency } from '../utils/currency'

export type PaymentLifecycleStage =
  | 'Payment Initiated'
  | 'Payment Validated'
  | 'Gateway Selection'
  | 'Payment Processing'
  | 'Payment Successful'
  | 'Payment Failed'
  | 'Payment Pending'
  | 'Payment Timeout'
  | 'Payment Reversed'
  | 'Refund Initiated'
  | 'Refund Completed'

export type LifecycleStatusCategory =
  | 'success'
  | 'failed'
  | 'pending'
  | 'processing'
  | 'reversed'
  | 'unknown'

export type SimulationPaymentMethod =
  | 'UPI'
  | 'Credit Card'
  | 'Debit Card'
  | 'Net Banking'
  | 'Wallet'

export type CurrencyCode = SupportedCurrency

export type SimulationOutcome = 'Success' | 'Failure' | 'Pending' | 'Timeout'

export type ProcessingStepKey =
  | 'REQUEST_RECEIVED'
  | 'REQUEST_VALIDATION'
  | 'ROUTING_DECISION'
  | 'GATEWAY_COMMUNICATION'
  | 'GATEWAY_RESPONSE'
  | 'FINAL_STATUS'

export type ProcessingStepStatus =
  | 'waiting'
  | 'active'
  | 'completed'
  | 'failed'
  | 'pending'

export interface ProcessingStepState {
  key: ProcessingStepKey
  label: string
  description: string
  status: ProcessingStepStatus
  durationMs?: number
}

export interface TransactionLifecycleEvent {
  id: string
  stage: PaymentLifecycleStage
  category: LifecycleStatusCategory
  title: string
  description: string
  timestamp: string
  durationMs: number
}

export interface SimulatedTransaction {
  id: string
  referenceId: string
  merchantId: string
  merchantName: string
  /** Amount in integer minor units (e.g., paise/cents) */
  amountMinor: number
  currency: CurrencyCode
  paymentMethod: SimulationPaymentMethod
  methodMetadataLabel: string
  gateway: GatewayId
  status: PaymentLifecycleStage
  statusCategory: LifecycleStatusCategory
  createdAt: string
  completedAt: string | null
  processingDurationMs: number
  gatewayResponseCode: string
  failureReason?: string
  lifecycleTimeline: TransactionLifecycleEvent[]
  refundedAmountMinor: number
  isSimulated: true
  /** Optional Phase 5 orchestration metadata */
  originalGateway?: string
  finalGateway?: string
  routingStrategy?: string
  matchedRules?: string[]
  retryCount?: number
  failoverHistory?: string[]
  processingFeeMinor?: number
}

export type Transaction = SimulatedTransaction

export type RefundStatus = 'Initiated' | 'Processing' | 'Completed' | 'Failed'

export interface SimulatedRefund {
  refundId: string
  refundReferenceId: string
  transactionId: string
  transactionReferenceId: string
  merchantName: string
  originalAmountMinor: number
  refundAmountMinor: number
  currency: CurrencyCode
  refundType: 'Full' | 'Partial'
  reason: string
  status: RefundStatus
  createdAt: string
  completedAt: string | null
  isSimulated: true
}

export type Refund = SimulatedRefund

export interface SimulationRequest {
  referenceId: string
  merchantId: string
  merchantName: string
  amountMinor: number
  currency: CurrencyCode
  paymentMethod: SimulationPaymentMethod
  preferredGateway: GatewayId | 'AUTO'
  outcome: SimulationOutcome
}

export interface SimulationResult {
  transaction: SimulatedTransaction
  selectedGateway: GatewayId
  routingReason: string
}

export interface TransactionFilterCriteria {
  search?: string
  status?: 'ALL' | PaymentLifecycleStage
  gateway?: 'ALL' | GatewayId
  paymentMethod?: 'ALL' | SimulationPaymentMethod
  dateFrom?: string
  dateTo?: string
}

export interface RefundRequestInput {
  transactionId: string
  refundAmountMinor: number
  refundType: 'Full' | 'Partial'
  reason: string
}
