import type {
  FraudAlert,
  FraudAlertStatus,
  RiskAssessment,
  RiskDecision,
  RiskEvaluationInput,
  RiskLevel,
  RiskListEntry,
  RiskRuleCondition,
  RiskSignal,
  RiskSummaryStats,
  TriggeredRiskRule,
} from '../types/riskFraud'
import {
  INITIAL_FRAUD_ALERTS,
  INITIAL_RISK_ASSESSMENTS,
} from '../data/riskFraudMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import {
  getRiskListEntries,
  getRiskRules,
  getRiskThresholds,
  incrementRuleHitCounts,
} from './riskRulesService'
import { getTransactions } from './simulationService'

export const RISK_ASSESSMENTS_KEY = 'payroute_risk_assessments_v1'
export const FRAUD_ALERTS_KEY = 'payroute_fraud_alerts_v1'

const DECISION_SEVERITY: Record<RiskDecision, number> = {
  ALLOW: 0,
  CHALLENGE: 1,
  REVIEW: 2,
  BLOCK: 3,
}

export function getRiskAssessments(): RiskAssessment[] {
  return safeReadArray<RiskAssessment>(
    RISK_ASSESSMENTS_KEY,
    INITIAL_RISK_ASSESSMENTS
  )
}

export function saveRiskAssessments(assessments: RiskAssessment[]): void {
  safeWriteJson(RISK_ASSESSMENTS_KEY, assessments)
}

export function getFraudAlerts(statusFilter?: FraudAlertStatus | 'ALL'): FraudAlert[] {
  const all = safeReadArray<FraudAlert>(FRAUD_ALERTS_KEY, INITIAL_FRAUD_ALERTS)
  if (!statusFilter || statusFilter === 'ALL') return all
  return all.filter((a) => a.status === statusFilter)
}

export function saveFraudAlerts(alerts: FraudAlert[]): void {
  safeWriteJson(FRAUD_ALERTS_KEY, alerts)
}

export function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 80) return 'CRITICAL'
  if (score >= 60) return 'HIGH'
  if (score >= 35) return 'MEDIUM'
  return 'LOW'
}

export function scoreToDecision(
  score: number,
  thresholds = getRiskThresholds()
): RiskDecision {
  if (score >= thresholds.blockScore) return 'BLOCK'
  if (score >= thresholds.reviewScore) return 'REVIEW'
  if (score >= thresholds.challengeScore) return 'CHALLENGE'
  return 'ALLOW'
}

function findListMatch(
  entries: RiskListEntry[],
  listType: 'ALLOWLIST' | 'BLOCKLIST',
  input: RiskEvaluationInput,
  country: string
): RiskListEntry | undefined {
  const candidates: Record<RiskListEntry['entityType'], string | undefined> = {
    MERCHANT: input.merchantId,
    EMAIL: input.customerEmail,
    DEVICE: input.deviceId,
    IP: input.ipAddress,
    COUNTRY: country,
    REFERENCE: input.referenceId,
  }

  return entries.find((entry) => {
    if (!entry.active || entry.listType !== listType) return false
    const candidate = candidates[entry.entityType]
    if (!candidate) return false
    return candidate.trim().toLowerCase() === entry.value.trim().toLowerCase()
  })
}

function evaluateCondition(
  cond: RiskRuleCondition,
  context: Record<string, string | number | boolean>
): { matched: boolean; reason: string } {
  const actual = context[cond.field]
  const rawExpected = cond.value.trim()

  if (typeof actual === 'number') {
    const expectedNum = Number(rawExpected)
    if (!Number.isFinite(expectedNum)) {
      return { matched: false, reason: `Invalid numeric value ${rawExpected}` }
    }
    switch (cond.operator) {
      case 'gt':
        return {
          matched: actual > expectedNum,
          reason: `${cond.field} (${actual}) > ${expectedNum}`,
        }
      case 'gte':
        return {
          matched: actual >= expectedNum,
          reason: `${cond.field} (${actual}) >= ${expectedNum}`,
        }
      case 'lt':
        return {
          matched: actual < expectedNum,
          reason: `${cond.field} (${actual}) < ${expectedNum}`,
        }
      case 'lte':
        return {
          matched: actual <= expectedNum,
          reason: `${cond.field} (${actual}) <= ${expectedNum}`,
        }
      case 'eq':
        return {
          matched: actual === expectedNum,
          reason: `${cond.field} (${actual}) == ${expectedNum}`,
        }
      case 'neq':
        return {
          matched: actual !== expectedNum,
          reason: `${cond.field} (${actual}) != ${expectedNum}`,
        }
      case 'in': {
        const list = rawExpected.split(',').map((s) => Number(s.trim()))
        return {
          matched: list.includes(actual),
          reason: `${cond.field} (${actual}) in [${rawExpected}]`,
        }
      }
    }
  }

  if (typeof actual === 'boolean') {
    const expectedBool = rawExpected.toLowerCase() === 'true'
    const matched = cond.operator === 'neq' ? actual !== expectedBool : actual === expectedBool
    return {
      matched,
      reason: `${cond.field} (${actual}) ${cond.operator === 'neq' ? '!=' : '=='} ${expectedBool}`,
    }
  }

  const actualStr = String(actual).toLowerCase()
  const expectedStr = rawExpected.toLowerCase()
  switch (cond.operator) {
    case 'eq':
      return {
        matched: actualStr === expectedStr,
        reason: `${cond.field} ("${actual}") == "${rawExpected}"`,
      }
    case 'neq':
      return {
        matched: actualStr !== expectedStr,
        reason: `${cond.field} ("${actual}") != "${rawExpected}"`,
      }
    case 'in': {
      const list = rawExpected.split(',').map((s) => s.trim().toLowerCase())
      return {
        matched: list.includes(actualStr),
        reason: `${cond.field} ("${actual}") in [${rawExpected}]`,
      }
    }
    default:
      return {
        matched: false,
        reason: `Operator ${cond.operator} not supported for ${cond.field}`,
      }
  }
}

export function computeEntityVelocity(
  merchantId: string,
  windowMinutes: number,
  referenceTimestampIso?: string
): { count: number; amountMinor: number } {
  const refMs = referenceTimestampIso
    ? new Date(referenceTimestampIso).getTime()
    : Date.now()
  const cutoffMs = refMs - windowMinutes * 60 * 1000
  const txns = getTransactions()

  let count = 0
  let amountMinor = 0
  for (const txn of txns) {
    if (txn.merchantId !== merchantId) continue
    const ts = new Date(txn.createdAt).getTime()
    if (ts >= cutoffMs && ts <= refMs) {
      count += 1
      amountMinor += txn.amountMinor
    }
  }
  return { count, amountMinor }
}

export function evaluateRisk(input: RiskEvaluationInput): RiskAssessment {
  const nowIso = input.timestamp ?? new Date().toISOString()
  const country = (input.country ?? 'IN').trim().toUpperCase()
  const referenceId =
    input.referenceId?.trim() || `REF-RSK-${Date.now().toString().slice(-6)}`
  const thresholds = getRiskThresholds()
  const listEntries = getRiskListEntries()
  const rules = getRiskRules().filter((r) => r.enabled)

  const computedVelocity = computeEntityVelocity(
    input.merchantId,
    thresholds.velocityWindowMinutes,
    nowIso
  )
  const velocityCount1h =
    input.velocityCount1h !== undefined
      ? Math.max(0, Math.round(input.velocityCount1h))
      : computedVelocity.count
  const velocityAmount1h =
    input.velocityAmount1h !== undefined
      ? Math.max(0, Math.round(input.velocityAmount1h))
      : computedVelocity.amountMinor + input.amountMinor

  const persist = input.persist !== false
  const assessmentId = `ra-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

  // 1. Blocklist override
  if (thresholds.enableBlocklist) {
    const blockMatch = findListMatch(listEntries, 'BLOCKLIST', input, country)
    if (blockMatch) {
      const blockedAssessment: RiskAssessment = {
        id: assessmentId,
        referenceId,
        transactionId: input.transactionId,
        merchantId: input.merchantId,
        merchantName: input.merchantName,
        amountMinor: input.amountMinor,
        currency: input.currency,
        paymentMethod: input.paymentMethod,
        country,
        deviceId: input.deviceId,
        ipAddress: input.ipAddress,
        customerEmail: input.customerEmail,
        riskScore: 100,
        riskLevel: 'CRITICAL',
        decision: 'BLOCK',
        blocklistMatch: `${blockMatch.entityType}: ${blockMatch.value}`,
        triggeredRules: [],
        signals: [
          {
            key: 'blocklist',
            label: 'Blocklist Match',
            scoreContribution: 100,
            severity: 'CRITICAL',
            detail: `Matched active BLOCKLIST entry (${blockMatch.entityType}: ${blockMatch.value}) — ${blockMatch.reason}.`,
          },
        ],
        velocityCount1h,
        velocityAmount1h,
        explanation: `Blocked automatically by active blocklist match (${blockMatch.entityType}: ${blockMatch.value}).`,
        evaluatedAt: nowIso,
        isSimulated: true,
      }
      if (persist) {
        persistAssessmentAndMaybeAlert(blockedAssessment, thresholds.enableAutoAlert)
      }
      return blockedAssessment
    }
  }

  // 2. Allowlist override
  if (thresholds.enableAllowlist) {
    const allowMatch = findListMatch(listEntries, 'ALLOWLIST', input, country)
    if (allowMatch) {
      const allowedAssessment: RiskAssessment = {
        id: assessmentId,
        referenceId,
        transactionId: input.transactionId,
        merchantId: input.merchantId,
        merchantName: input.merchantName,
        amountMinor: input.amountMinor,
        currency: input.currency,
        paymentMethod: input.paymentMethod,
        country,
        deviceId: input.deviceId,
        ipAddress: input.ipAddress,
        customerEmail: input.customerEmail,
        riskScore: 0,
        riskLevel: 'LOW',
        decision: 'ALLOW',
        allowlistMatch: `${allowMatch.entityType}: ${allowMatch.value}`,
        triggeredRules: [],
        signals: [
          {
            key: 'allowlist',
            label: 'Allowlist Match',
            scoreContribution: 0,
            severity: 'LOW',
            detail: `Matched active ALLOWLIST entry (${allowMatch.entityType}: ${allowMatch.value}) — ${allowMatch.reason}.`,
          },
        ],
        velocityCount1h,
        velocityAmount1h,
        explanation: `Approved automatically by active allowlist match (${allowMatch.entityType}: ${allowMatch.value}).`,
        evaluatedAt: nowIso,
        isSimulated: true,
      }
      if (persist) {
        persistAssessmentAndMaybeAlert(allowedAssessment, thresholds.enableAutoAlert)
      }
      return allowedAssessment
    }
  }

  // 3. Heuristic baseline signals
  const signals: RiskSignal[] = []
  let score = 5

  if (input.amountMinor >= thresholds.highAmountThresholdMinor) {
    const amtScore = input.amountMinor >= thresholds.highAmountThresholdMinor * 2 ? 15 : 10
    score += amtScore
    signals.push({
      key: 'high_amount',
      label: 'Elevated Transaction Amount',
      scoreContribution: amtScore,
      severity: amtScore >= 15 ? 'HIGH' : 'MEDIUM',
      detail: `Amount (${(input.amountMinor / 100).toFixed(2)} ${input.currency}) exceeds threshold (${(thresholds.highAmountThresholdMinor / 100).toFixed(2)}).`,
    })
  }

  if (velocityCount1h >= thresholds.maxTxnsPerHour) {
    score += 12
    signals.push({
      key: 'velocity_count',
      label: 'Velocity Spike',
      scoreContribution: 12,
      severity: 'HIGH',
      detail: `${velocityCount1h} attempts observed inside ${thresholds.velocityWindowMinutes}m window (threshold: ${thresholds.maxTxnsPerHour}).`,
    })
  }

  if (velocityAmount1h >= thresholds.maxAmountPerHourMinor) {
    score += 10
    signals.push({
      key: 'velocity_amount',
      label: 'Cumulative Spend Spike',
      scoreContribution: 10,
      severity: 'MEDIUM',
      detail: `Hourly spend (${(velocityAmount1h / 100).toFixed(2)}) exceeds configured cap (${(thresholds.maxAmountPerHourMinor / 100).toFixed(2)}).`,
    })
  }

  if (input.isNewDevice) {
    score += 8
    signals.push({
      key: 'new_device',
      label: 'New Device Fingerprint',
      scoreContribution: 8,
      severity: 'MEDIUM',
      detail: input.deviceId
        ? `First seen transaction from device ${input.deviceId}.`
        : 'Transaction initiated from an unrecognized device.',
    })
  }

  if (input.geoMismatch) {
    score += 12
    signals.push({
      key: 'geo_mismatch',
      label: 'Geolocation Mismatch',
      scoreContribution: 12,
      severity: 'MEDIUM',
      detail: `IP geolocation disagrees with declared billing country (${country}).`,
    })
  }

  // 4. Rule engine evaluation
  const context: Record<string, string | number | boolean> = {
    amountMinor: input.amountMinor,
    velocityCount1h,
    velocityAmount1h,
    paymentMethod: input.paymentMethod,
    currency: input.currency,
    country,
    merchantId: input.merchantId,
    isNewDevice: Boolean(input.isNewDevice),
    geoMismatch: Boolean(input.geoMismatch),
  }

  const triggeredRules: TriggeredRiskRule[] = []
  let strongestRuleAction: RiskDecision = 'ALLOW'

  for (const rule of rules) {
    const evals = rule.conditions.map((c) => evaluateCondition(c, context))
    if (evals.every((e) => e.matched)) {
      triggeredRules.push({
        ruleId: rule.id,
        ruleName: rule.name,
        category: rule.category,
        scoreImpact: rule.scoreImpact,
        action: rule.action,
        reason: evals.map((e) => e.reason).join(' AND '),
      })
      score += rule.scoreImpact
      if (DECISION_SEVERITY[rule.action] > DECISION_SEVERITY[strongestRuleAction]) {
        strongestRuleAction = rule.action
      }
    }
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)))
  const thresholdDecision = scoreToDecision(finalScore, thresholds)
  const decision: RiskDecision =
    DECISION_SEVERITY[strongestRuleAction] > DECISION_SEVERITY[thresholdDecision]
      ? strongestRuleAction
      : thresholdDecision
  const riskLevel = scoreToRiskLevel(finalScore)

  if (signals.length === 0 && triggeredRules.length === 0) {
    signals.push({
      key: 'clean_baseline',
      label: 'Clean Behavioral Profile',
      scoreContribution: finalScore,
      severity: 'LOW',
      detail: 'No risk rules triggered; normal velocity and transaction profile.',
    })
  }

  const explanation =
    triggeredRules.length > 0
      ? `${decision} recommended (score ${finalScore}/100): ${triggeredRules.length} risk rule(s) triggered (${triggeredRules.map((r) => r.ruleName).join(', ')}).`
      : decision === 'ALLOW'
        ? `Low risk (score ${finalScore}/100). Approved automatically.`
        : `${decision} recommended (score ${finalScore}/100) based on behavioral signals.`

  const assessment: RiskAssessment = {
    id: assessmentId,
    referenceId,
    transactionId: input.transactionId,
    merchantId: input.merchantId,
    merchantName: input.merchantName,
    amountMinor: input.amountMinor,
    currency: input.currency,
    paymentMethod: input.paymentMethod,
    country,
    deviceId: input.deviceId,
    ipAddress: input.ipAddress,
    customerEmail: input.customerEmail,
    riskScore: finalScore,
    riskLevel,
    decision,
    triggeredRules,
    signals,
    velocityCount1h,
    velocityAmount1h,
    explanation,
    evaluatedAt: nowIso,
    isSimulated: true,
  }

  if (persist) {
    incrementRuleHitCounts(triggeredRules.map((r) => r.ruleId))
    persistAssessmentAndMaybeAlert(assessment, thresholds.enableAutoAlert)
  }

  return assessment
}

function persistAssessmentAndMaybeAlert(
  assessment: RiskAssessment,
  enableAutoAlert: boolean
): void {
  const existing = getRiskAssessments()
  saveRiskAssessments([assessment, ...existing].slice(0, 200))

  if (
    enableAutoAlert &&
    (assessment.decision === 'REVIEW' || assessment.decision === 'BLOCK')
  ) {
    const existingAlerts = getFraudAlerts()
    const ruleNames = assessment.blocklistMatch
      ? [`Blocklist: ${assessment.blocklistMatch.split(':')[0]}`]
      : assessment.triggeredRules.map((r) => r.ruleName)

    const alert: FraudAlert = {
      id: `fa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      assessmentId: assessment.id,
      referenceId: assessment.referenceId,
      transactionId: assessment.transactionId,
      merchantId: assessment.merchantId,
      merchantName: assessment.merchantName,
      amountMinor: assessment.amountMinor,
      currency: assessment.currency,
      riskScore: assessment.riskScore,
      riskLevel: assessment.riskLevel,
      decision: assessment.decision,
      status: 'OPEN',
      triggeredRuleNames: ruleNames.length > 0 ? ruleNames : ['Behavioral Risk Score'],
      assignedTo: 'Risk Analyst Queue',
      createdAt: assessment.evaluatedAt,
      updatedAt: assessment.evaluatedAt,
      isSimulated: true,
    }
    saveFraudAlerts([alert, ...existingAlerts].slice(0, 200))
  }
}

export function updateFraudAlertStatus(
  alertId: string,
  nextStatus: FraudAlertStatus,
  resolutionNote?: string,
  assignedTo?: string
): FraudAlert | null {
  const existing = getFraudAlerts()
  const idx = existing.findIndex((a) => a.id === alertId)
  if (idx === -1) return null

  const nowIso = new Date().toISOString()
  const isTerminal =
    nextStatus === 'APPROVED' ||
    nextStatus === 'CONFIRMED_FRAUD' ||
    nextStatus === 'DISMISSED'

  const updated: FraudAlert = {
    ...existing[idx],
    status: nextStatus,
    assignedTo: assignedTo ?? existing[idx].assignedTo,
    resolutionNote:
      resolutionNote !== undefined ? resolutionNote.trim() : existing[idx].resolutionNote,
    updatedAt: nowIso,
    resolvedAt: isTerminal ? nowIso : existing[idx].resolvedAt,
  }

  const next = [...existing]
  next[idx] = updated
  saveFraudAlerts(next)
  return updated
}

export function getRiskSummaryStats(): RiskSummaryStats {
  const assessments = getRiskAssessments()
  const alerts = getFraudAlerts()
  const totalAssessments = assessments.length

  const avgRiskScore =
    totalAssessments > 0
      ? Number(
          (
            assessments.reduce((acc, a) => acc + a.riskScore, 0) / totalAssessments
          ).toFixed(1)
        )
      : 0

  const blockedCount = assessments.filter((a) => a.decision === 'BLOCK').length
  const reviewCount = assessments.filter((a) => a.decision === 'REVIEW').length
  const challengeCount = assessments.filter((a) => a.decision === 'CHALLENGE').length
  const allowCount = assessments.filter((a) => a.decision === 'ALLOW').length
  const blockRatePercent =
    totalAssessments > 0
      ? Number(((blockedCount / totalAssessments) * 100).toFixed(1))
      : 0

  const openAlertsCount = alerts.filter(
    (a) => a.status === 'OPEN' || a.status === 'INVESTIGATING'
  ).length
  const confirmedFraudCount = alerts.filter(
    (a) => a.status === 'CONFIRMED_FRAUD'
  ).length

  const buckets = [
    { bucket: '0–19', min: 0, max: 19 },
    { bucket: '20–39', min: 20, max: 39 },
    { bucket: '40–59', min: 40, max: 59 },
    { bucket: '60–79', min: 60, max: 79 },
    { bucket: '80–100', min: 80, max: 100 },
  ]
  const scoreDistribution = buckets.map((b) => ({
    bucket: b.bucket,
    count: assessments.filter((a) => a.riskScore >= b.min && a.riskScore <= b.max).length,
  }))

  const decisionBreakdown: RiskSummaryStats['decisionBreakdown'] = [
    { decision: 'ALLOW', count: allowCount, color: '#10b981' },
    { decision: 'CHALLENGE', count: challengeCount, color: '#f59e0b' },
    { decision: 'REVIEW', count: reviewCount, color: '#6366f1' },
    { decision: 'BLOCK', count: blockedCount, color: '#ef4444' },
  ]

  const levelBreakdown: RiskSummaryStats['levelBreakdown'] = [
    {
      level: 'LOW',
      count: assessments.filter((a) => a.riskLevel === 'LOW').length,
      color: '#10b981',
    },
    {
      level: 'MEDIUM',
      count: assessments.filter((a) => a.riskLevel === 'MEDIUM').length,
      color: '#f59e0b',
    },
    {
      level: 'HIGH',
      count: assessments.filter((a) => a.riskLevel === 'HIGH').length,
      color: '#f97316',
    },
    {
      level: 'CRITICAL',
      count: assessments.filter((a) => a.riskLevel === 'CRITICAL').length,
      color: '#ef4444',
    },
  ]

  return {
    totalAssessments,
    avgRiskScore,
    blockedCount,
    reviewCount,
    challengeCount,
    allowCount,
    blockRatePercent,
    openAlertsCount,
    confirmedFraudCount,
    scoreDistribution,
    decisionBreakdown,
    levelBreakdown,
  }
}
