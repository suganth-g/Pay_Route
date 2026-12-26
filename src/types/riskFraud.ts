import type { CurrencyCode, SimulationPaymentMethod } from './index'

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type RiskDecision = 'ALLOW' | 'CHALLENGE' | 'REVIEW' | 'BLOCK'

export type FraudAlertStatus =
  | 'OPEN'
  | 'INVESTIGATING'
  | 'APPROVED'
  | 'CONFIRMED_FRAUD'
  | 'DISMISSED'

export type RiskRuleCategory =
  | 'Amount'
  | 'Velocity'
  | 'Geography'
  | 'Device'
  | 'Method'
  | 'Merchant'

export type RiskRuleField =
  | 'amountMinor'
  | 'velocityCount1h'
  | 'velocityAmount1h'
  | 'paymentMethod'
  | 'currency'
  | 'country'
  | 'merchantId'
  | 'isNewDevice'
  | 'geoMismatch'

export type RiskRuleOperator =
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'eq'
  | 'neq'
  | 'in'

export interface RiskRuleCondition {
  field: RiskRuleField
  operator: RiskRuleOperator
  value: string
}

export interface RiskRule {
  id: string
  name: string
  description: string
  category: RiskRuleCategory
  enabled: boolean
  priority: number
  /** Score delta added when rule triggers (typically 5–60) */
  scoreImpact: number
  action: RiskDecision
  conditions: RiskRuleCondition[]
  hitCount: number
  createdAt: string
  updatedAt: string
}

export interface RiskEvaluationInput {
  referenceId?: string
  transactionId?: string
  merchantId: string
  merchantName: string
  amountMinor: number
  currency: CurrencyCode
  paymentMethod: SimulationPaymentMethod
  country?: string
  deviceId?: string
  ipAddress?: string
  customerEmail?: string
  velocityCount1h?: number
  velocityAmount1h?: number
  isNewDevice?: boolean
  geoMismatch?: boolean
  timestamp?: string
  persist?: boolean
}

export interface TriggeredRiskRule {
  ruleId: string
  ruleName: string
  category: RiskRuleCategory
  scoreImpact: number
  action: RiskDecision
  reason: string
}

export interface RiskSignal {
  key: string
  label: string
  scoreContribution: number
  severity: RiskLevel
  detail: string
}

export interface RiskAssessment {
  id: string
  referenceId: string
  transactionId?: string
  merchantId: string
  merchantName: string
  amountMinor: number
  currency: CurrencyCode
  paymentMethod: SimulationPaymentMethod
  country: string
  deviceId?: string
  ipAddress?: string
  customerEmail?: string
  riskScore: number
  riskLevel: RiskLevel
  decision: RiskDecision
  allowlistMatch?: string
  blocklistMatch?: string
  triggeredRules: TriggeredRiskRule[]
  signals: RiskSignal[]
  velocityCount1h: number
  velocityAmount1h: number
  explanation: string
  evaluatedAt: string
  isSimulated: true
}

export interface FraudAlert {
  id: string
  assessmentId: string
  referenceId: string
  transactionId?: string
  merchantId: string
  merchantName: string
  amountMinor: number
  currency: CurrencyCode
  riskScore: number
  riskLevel: RiskLevel
  decision: RiskDecision
  status: FraudAlertStatus
  triggeredRuleNames: string[]
  assignedTo?: string
  resolutionNote?: string
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  isSimulated: true
}

export type RiskListType = 'ALLOWLIST' | 'BLOCKLIST'

export type RiskEntityType =
  | 'MERCHANT'
  | 'EMAIL'
  | 'DEVICE'
  | 'IP'
  | 'COUNTRY'
  | 'REFERENCE'

export interface RiskListEntry {
  id: string
  listType: RiskListType
  entityType: RiskEntityType
  value: string
  reason: string
  active: boolean
  createdAt: string
  createdBy: string
}

export interface RiskThresholds {
  challengeScore: number
  reviewScore: number
  blockScore: number
  velocityWindowMinutes: number
  maxTxnsPerHour: number
  maxAmountPerHourMinor: number
  highAmountThresholdMinor: number
  enableBlocklist: boolean
  enableAllowlist: boolean
  enableAutoAlert: boolean
  updatedAt: string
}

export interface RiskSummaryStats {
  totalAssessments: number
  avgRiskScore: number
  blockedCount: number
  reviewCount: number
  challengeCount: number
  allowCount: number
  blockRatePercent: number
  openAlertsCount: number
  confirmedFraudCount: number
  scoreDistribution: { bucket: string; count: number }[]
  decisionBreakdown: { decision: RiskDecision; count: number; color: string }[]
  levelBreakdown: { level: RiskLevel; count: number; color: string }[]
}
