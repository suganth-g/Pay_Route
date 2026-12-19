import type { CurrencyCode, GatewayId, SimulationPaymentMethod } from './index'

export type ManagedGatewayStatus =
  | 'Active'
  | 'Inactive'
  | 'Degraded'
  | 'Maintenance'
  | 'Failed'

export type GatewayProviderName =
  | 'Razorpay'
  | 'Stripe'
  | 'PayU'
  | 'Cashfree'
  | 'Adyen'
  | string

export type CircuitBreakerState = 'Closed' | 'Open' | 'Half-Open'

export interface ManagedGateway {
  id: string
  /** Maps to GatewayId when used in Phase 2-4, or custom ID */
  name: string
  provider: GatewayProviderName
  status: ManagedGatewayStatus
  enabled: boolean
  priority: number
  weightPercent: number
  /** Processing fee percentage, e.g. 1.75 means 1.75% */
  feePercent: number
  /** Flat fee in minor units */
  flatFeeMinor: number
  minAmountMinor: number
  maxAmountMinor: number
  timeoutThresholdMs: number
  healthThresholdPercent: number
  supportedCurrencies: CurrencyCode[]
  supportedMethods: SimulationPaymentMethod[]
  /** Dummy simulated credentials only */
  merchantCode: string
  apiKeyLabel: string
  /** Simulated live metrics */
  successRate: number
  failureRate: number
  avgLatencyMs: number
  p95LatencyMs: number
  availabilityPercent: number
  errorRatePercent: number
  totalTransactions: number
  healthScore: number
  lastHealthCheck: string
  circuitBreaker: CircuitBreakerState
  consecutiveFailures: number
  createdAt: string
  isSimulated: true
}

export type RoutingStrategy =
  | 'Smart'
  | 'Weighted'
  | 'Priority'
  | 'Cost-Based'
  | 'Latency-Based'
  | 'Failover'
  | 'Best Performance'
  | 'Lowest Cost'
  | 'Highest Success Rate'
  | 'Priority Based'
  | 'Weighted Distribution'
  | 'Rule Based'

export interface RoutingRuleCondition {
  minAmountMinor?: number
  maxAmountMinor?: number
  currency?: CurrencyCode | 'ANY'
  country?: string | 'ANY'
  paymentMethod?: SimulationPaymentMethod | 'ANY'
  cardNetwork?: 'Visa' | 'Mastercard' | 'RuPay' | 'Amex' | 'ANY'
  merchantId?: string | 'ANY'
  requireHealthyGateway?: boolean
  minSuccessRate?: number
}

export interface RoutingRuleAction {
  targetGatewayId?: string
  targetGatewayGroup?: string
  applyStrategy?: RoutingStrategy
  fallbackGatewayId?: string
  maxRetries?: number
}

export interface RoutingRule {
  id: string
  name: string
  description: string
  enabled: boolean
  priority: number
  conditions: RoutingRuleCondition
  actions: RoutingRuleAction
  createdAt: string
  updatedAt: string
}

export interface RuleEvaluationTrace {
  ruleId: string
  ruleName: string
  priority: number
  matched: boolean
  reason: string
}

export interface GatewayScoreTrace {
  gatewayId: string
  gatewayName: string
  eligible: boolean
  score: number
  reason: string
}

export interface RoutingExecutionStep {
  step: string
  status: 'completed' | 'failed' | 'skipped' | 'retried'
  detail: string
  timestamp: string
  durationMs: number
}

export interface RoutingDecisionResult {
  id: string
  strategyUsed: RoutingStrategy
  selectedGatewayId: string | null
  selectedGatewayName: string | null
  originalGatewayName: string | null
  finalGatewayName: string | null
  rejectedGateways: { gatewayName: string; reason: string }[]
  matchedRules: RuleEvaluationTrace[]
  gatewayScores: GatewayScoreTrace[]
  retryCount: number
  failoverHistory: string[]
  executionTimeline: RoutingExecutionStep[]
  finalStatus: 'Payment Successful' | 'Payment Failed'
  processingFeeMinor: number
  responseTimeMs: number
  explanation: string
  timestamp: string
}

export interface FailoverConfig {
  primaryGatewayId: string
  backupGatewayId: string
  maxRetries: number
  retryDelayMs: number
  exponentialBackoff: boolean
  timeoutMs: number
  circuitBreakerFailureThreshold: number
  recoveryCheckIntervalSec: number
}

export interface FailoverEvent {
  id: string
  timestamp: string
  fromGateway: string
  toGateway: string
  reason: string
  retryAttempt: number
  circuitStateAfter: CircuitBreakerState
  recovered: boolean
}

export interface GatewayHealthEvent {
  id: string
  gatewayId: string
  gatewayName: string
  timestamp: string
  previousStatus: ManagedGatewayStatus
  newStatus: ManagedGatewayStatus
  latencyMs: number
  successRate: number
  note: string
}

export type { GatewayId }
