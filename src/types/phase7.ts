import type {
  CurrencyCode,
  RoutingDecisionResult,
  RoutingStrategy,
  SimulationPaymentMethod,
} from './index'

export interface RoutingEngineSettings {
  defaultStrategy: RoutingStrategy
  performanceWeights: {
    successRate: number
    latency: number
    cost: number
    availability: number
  }
  enableDuplicateProtection: boolean
  enableRuleEvaluation: boolean
  updatedAt: string
}

export interface RoutingHistoryEntry extends RoutingDecisionResult {
  merchantId: string
  merchantName: string
  amountMinor: number
  currency: CurrencyCode
  paymentMethod: SimulationPaymentMethod
  referenceId: string
  transactionId?: string
  duplicateBlocked?: boolean
}
