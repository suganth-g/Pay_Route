import type {
  CurrencyCode,
  GatewayId,
  GatewayScoreTrace,
  ManagedGateway,
  RoutingDecisionResult,
  RoutingExecutionStep,
  RoutingStrategy,
  SimulatedTransaction,
  SimulationPaymentMethod,
} from '../types'
import { getGateways, updateGateway } from './gatewayService'
import { evaluateRoutingRules } from './routingRulesEngine'
import {
  getFailoverConfig,
  recordFailoverEvent,
  recordGatewayFailureForCircuitBreaker,
} from './failoverEngine'
import {
  getTransactions,
  saveTransactionsToStorage,
} from './simulationService'
import { getMerchantConfiguration } from './merchantConfigurationService'
import { getMerchantById } from './merchantService'
import {
  appendRoutingHistory,
  getRoutingEngineSettings,
} from './routingHistoryService'
import type { RoutingEngineSettings } from '../types'
import { METHOD_METADATA_LABELS } from '../data/simulationMockData'
import { getLifecycleCategory } from '../utils/lifecycleHelpers'

export interface SimulateRoutingInput {
  amountMinor: number
  currency: CurrencyCode
  country: string
  paymentMethod: SimulationPaymentMethod
  merchantId: string
  merchantName: string
  strategy: RoutingStrategy
  simulatePrimaryFailure?: boolean
  referenceId?: string
}

function mapToPhase4GatewayId(name: string): GatewayId {
  const lower = name.toLowerCase()
  if (lower.includes('razorpay') || lower.includes('gateway a')) return 'Gateway A'
  if (lower.includes('stripe') || lower.includes('adyen') || lower.includes('gateway b')) {
    return 'Gateway B'
  }
  return 'Gateway C'
}

export function scoreGatewaySmart(
  gw: ManagedGateway,
  settings?: RoutingEngineSettings
): number {
  const weights = settings?.performanceWeights ?? {
    successRate: 45,
    latency: 25,
    cost: 15,
    availability: 15,
  }
  const successComponent = gw.successRate * (weights.successRate / 100)
  const latencyComponent =
    Math.max(0, 100 - gw.avgLatencyMs / 10) * (weights.latency / 100)
  const costComponent =
    Math.max(0, 100 - gw.feePercent * 20) * (weights.cost / 100)
  const availComponent = gw.availabilityPercent * (weights.availability / 100)
  return Number(
    (successComponent + latencyComponent + costComponent + availComponent).toFixed(2)
  )
}

function pickWeightedGatewayDeterministic(
  eligible: ManagedGateway[],
  seedText?: string
): ManagedGateway {
  const totalWeight = eligible.reduce((sum, g) => sum + Math.max(1, g.weightPercent), 0)
  let roll: number
  if (seedText && seedText.trim().length > 0) {
    let hash = 0
    for (let i = 0; i < seedText.length; i++) {
      hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0
    }
    roll = hash % totalWeight
  } else {
    roll = Math.random() * totalWeight
  }
  for (const gw of eligible) {
    roll -= Math.max(1, gw.weightPercent)
    if (roll < 0) return gw
  }
  return eligible[0]
}

export function simulateIntelligentRouting(
  input: SimulateRoutingInput
): RoutingDecisionResult {
  const now = new Date()
  const engineSettings = getRoutingEngineSettings()
  const existingTxns = getTransactions()
  const providedRef = input.referenceId?.trim()

  // Duplicate transaction protection check
  if (
    engineSettings.enableDuplicateProtection &&
    providedRef &&
    existingTxns.some(
      (t) => t.referenceId.toLowerCase() === providedRef.toLowerCase()
    )
  ) {
    const blockedResult: RoutingDecisionResult = {
      id: `rt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      strategyUsed: input.strategy,
      selectedGatewayId: null,
      selectedGatewayName: null,
      originalGatewayName: null,
      finalGatewayName: null,
      rejectedGateways: [],
      matchedRules: [],
      gatewayScores: [],
      retryCount: 0,
      failoverHistory: [`Duplicate reference blocked: ${providedRef}`],
      executionTimeline: [
        {
          step: 'Duplicate Protection Check',
          status: 'failed',
          detail: `Transaction reference "${providedRef}" already exists. Blocked duplicate execution.`,
          timestamp: now.toISOString(),
          durationMs: 10,
        },
      ],
      finalStatus: 'Payment Failed',
      processingFeeMinor: 0,
      responseTimeMs: 10,
      explanation: `Duplicate transaction protection rejected reference "${providedRef}".`,
      timestamp: now.toISOString(),
    }

    appendRoutingHistory({
      ...blockedResult,
      merchantId: input.merchantId,
      merchantName: input.merchantName,
      amountMinor: input.amountMinor,
      currency: input.currency,
      paymentMethod: input.paymentMethod,
      referenceId: providedRef,
      duplicateBlocked: true,
    })

    return blockedResult
  }

  const allGateways = getGateways()
  const merchantRecord = getMerchantById(input.merchantId)
  const merchantBlocked =
    merchantRecord &&
    (merchantRecord.status === 'Suspended' || merchantRecord.status === 'Rejected')
  const merchantConfig = getMerchantConfiguration(input.merchantId)
  const rejectedGateways: { gatewayName: string; reason: string }[] = []
  const eligible: ManagedGateway[] = []

  const methodAllowedForMerchant =
    merchantConfig.payment.enabledMethods[input.paymentMethod]
  const currencyAllowedForMerchant =
    merchantConfig.payment.supportedCurrencies.includes(input.currency)
  const withinMerchantLimits =
    input.amountMinor >= merchantConfig.payment.minTransactionMinor &&
    input.amountMinor <= merchantConfig.payment.maxTransactionMinor

  for (const gw of allGateways) {
    if (merchantBlocked) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Merchant ${input.merchantId} is ${merchantRecord?.status}.`,
      })
      continue
    }
    if (!methodAllowedForMerchant) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Method ${input.paymentMethod} disabled in merchant configuration.`,
      })
      continue
    }
    if (!currencyAllowedForMerchant) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Currency ${input.currency} disabled in merchant configuration.`,
      })
      continue
    }
    if (!withinMerchantLimits) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Amount outside merchant configured limits.`,
      })
      continue
    }
    if (
      merchantConfig.routing.assignedGatewayIds.length > 0 &&
      !merchantConfig.routing.assignedGatewayIds.includes(gw.id)
    ) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Gateway not assigned in merchant routing configuration.`,
      })
      continue
    }
    if (!gw.enabled || gw.status === 'Inactive' || gw.status === 'Maintenance') {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Gateway is ${gw.status} or disabled.`,
      })
      continue
    }
    if (gw.circuitBreaker === 'Open' || gw.status === 'Failed') {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Circuit breaker is ${gw.circuitBreaker} (status: ${gw.status}).`,
      })
      continue
    }
    if (!gw.supportedCurrencies.includes(input.currency)) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Currency ${input.currency} not supported.`,
      })
      continue
    }
    if (!gw.supportedMethods.includes(input.paymentMethod)) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Method ${input.paymentMethod} not supported.`,
      })
      continue
    }
    if (
      input.amountMinor < gw.minAmountMinor ||
      input.amountMinor > gw.maxAmountMinor
    ) {
      rejectedGateways.push({
        gatewayName: gw.name,
        reason: `Amount outside gateway limits.`,
      })
      continue
    }
    eligible.push(gw)
  }

  const { traces: matchedRules, winningRule } = evaluateRoutingRules({
    amountMinor: input.amountMinor,
    currency: input.currency,
    country: input.country,
    paymentMethod: input.paymentMethod,
    merchantId: input.merchantId,
    eligibleGateways: eligible,
  })

  const effectiveStrategy: RoutingStrategy =
    winningRule?.actions.applyStrategy ?? input.strategy

  const executionTimeline: RoutingExecutionStep[] = [
    {
      step: 'Incoming Transaction',
      status: 'completed',
      detail: `Received ${input.currency} ${(input.amountMinor / 100).toFixed(2)} via ${input.paymentMethod} (${input.country}).`,
      timestamp: now.toISOString(),
      durationMs: 20,
    },
    {
      step: 'Rule Evaluation',
      status: 'completed',
      detail: winningRule
        ? `Matched rule "${winningRule.name}" (Priority ${winningRule.priority}).`
        : `Evaluated ${matchedRules.length} rules; using ${effectiveStrategy} strategy.`,
      timestamp: new Date(now.getTime() + 45).toISOString(),
      durationMs: 25,
    },
  ]

  if (eligible.length === 0) {
    executionTimeline.push({
      step: 'Gateway Selection',
      status: 'failed',
      detail: 'No eligible gateways available for this transaction.',
      timestamp: new Date(now.getTime() + 70).toISOString(),
      durationMs: 25,
    })

    const failedDecision: RoutingDecisionResult = {
      id: `rt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      strategyUsed: effectiveStrategy,
      selectedGatewayId: null,
      selectedGatewayName: null,
      originalGatewayName: null,
      finalGatewayName: null,
      rejectedGateways,
      matchedRules,
      gatewayScores: [],
      retryCount: 0,
      failoverHistory: ['No eligible gateways available'],
      executionTimeline,
      finalStatus: 'Payment Failed',
      processingFeeMinor: 0,
      responseTimeMs: 70,
      explanation: 'All configured gateways were filtered out by merchant configuration, gateway status, circuit breakers, limits, or currency/method support.',
      timestamp: now.toISOString(),
    }

    appendRoutingHistory({
      ...failedDecision,
      merchantId: input.merchantId,
      merchantName: input.merchantName,
      amountMinor: input.amountMinor,
      currency: input.currency,
      paymentMethod: input.paymentMethod,
      referenceId: providedRef || `REF-RT-${Date.now().toString().slice(-6)}`,
    })

    return failedDecision
  }

  // Score eligible gateways
  const gatewayScores: GatewayScoreTrace[] = eligible.map((gw) => ({
    gatewayId: gw.id,
    gatewayName: gw.name,
    eligible: true,
    score: scoreGatewaySmart(gw, engineSettings),
    reason: `Success ${gw.successRate}%, Latency ${gw.avgLatencyMs}ms, Fee ${gw.feePercent}%`,
  }))

  let selected: ManagedGateway = eligible[0]
  let selectionReason = ''

  if (winningRule?.actions.targetGatewayId) {
    const ruleTarget = eligible.find((g) => g.id === winningRule.actions.targetGatewayId)
    if (ruleTarget) {
      selected = ruleTarget
      selectionReason = `Forced by routing rule "${winningRule.name}".`
    }
  }

  if (!selectionReason && merchantConfig.routing.currencyRoutingMap[input.currency]) {
    const mappedId = merchantConfig.routing.currencyRoutingMap[input.currency]
    const mappedGw = eligible.find((g) => g.id === mappedId)
    if (mappedGw) {
      selected = mappedGw
      selectionReason = `Selected via merchant ${input.currency} currency routing preference.`
    }
  }

  if (!selectionReason) {
    switch (effectiveStrategy) {
      case 'Smart':
      case 'Best Performance': {
        const sorted = [...eligible].sort(
          (a, b) =>
            scoreGatewaySmart(b, engineSettings) -
            scoreGatewaySmart(a, engineSettings)
        )
        selected = sorted[0]
        selectionReason = `Highest Performance Score (${scoreGatewaySmart(
          selected,
          engineSettings
        )}).`
        break
      }
      case 'Highest Success Rate': {
        const sorted = [...eligible].sort((a, b) => b.successRate - a.successRate)
        selected = sorted[0]
        selectionReason = `Highest success rate (${selected.successRate}%).`
        break
      }
      case 'Weighted':
      case 'Weighted Distribution': {
        const weightedList = eligible.map((g) => ({
          ...g,
          weightPercent:
            merchantConfig.routing.weightedDistribution[g.id] ?? g.weightPercent,
        }))
        selected = pickWeightedGatewayDeterministic(weightedList, providedRef)
        selectionReason = `Selected via Weighted distribution (${selected.weightPercent}% weight).`
        break
      }
      case 'Priority':
      case 'Priority Based': {
        const sorted = [...eligible].sort(
          (a, b) =>
            (merchantConfig.routing.gatewayPriorities[a.id] ?? a.priority) -
            (merchantConfig.routing.gatewayPriorities[b.id] ?? b.priority)
        )
        selected = sorted[0]
        const prio =
          merchantConfig.routing.gatewayPriorities[selected.id] ?? selected.priority
        selectionReason = `Highest priority eligible gateway (Priority #${prio}).`
        break
      }
      case 'Cost-Based':
      case 'Lowest Cost': {
        const sorted = [...eligible].sort((a, b) => a.feePercent - b.feePercent)
        selected = sorted[0]
        selectionReason = `Lowest processing fee (${selected.feePercent}%).`
        break
      }
      case 'Latency-Based': {
        const sorted = [...eligible].sort((a, b) => a.avgLatencyMs - b.avgLatencyMs)
        selected = sorted[0]
        selectionReason = `Lowest average latency (${selected.avgLatencyMs} ms).`
        break
      }
      case 'Rule Based': {
        const sorted = [...eligible].sort(
          (a, b) =>
            scoreGatewaySmart(b, engineSettings) -
            scoreGatewaySmart(a, engineSettings)
        )
        selected = sorted[0]
        selectionReason = winningRule
          ? `Selected by matching rule "${winningRule.name}".`
          : `No explicit rule matched; fell back to Best Performance (${selected.name}).`
        break
      }
      case 'Failover': {
        const failoverCfg = getFailoverConfig()
        const primary = eligible.find((g) => g.id === failoverCfg.primaryGatewayId)
        selected = primary ?? eligible[0]
        selectionReason = `Failover primary gateway (${selected.name}) selected.`
        break
      }
    }
  }

  executionTimeline.push({
    step: 'Gateway Selection',
    status: 'completed',
    detail: `Selected ${selected.name}: ${selectionReason}`,
    timestamp: new Date(now.getTime() + 95).toISOString(),
    durationMs: 50,
  })

  const originalGatewayName = selected.name
  let finalGateway = selected
  let retryCount = 0
  const failoverHistory: string[] = []
  let finalStatus: 'Payment Successful' | 'Payment Failed' = 'Payment Successful'
  let responseTimeMs = selected.avgLatencyMs

  if (input.simulatePrimaryFailure) {
    const failoverCfg = getFailoverConfig()
    retryCount = 1
    const circuitAfter = recordGatewayFailureForCircuitBreaker(
      selected.id,
      failoverCfg.circuitBreakerFailureThreshold
    )

    executionTimeline.push({
      step: 'Gateway Response',
      status: 'failed',
      detail: `${selected.name} simulated failure. Circuit state: ${circuitAfter}.`,
      timestamp: new Date(now.getTime() + 260).toISOString(),
      durationMs: 165,
    })

    const backup =
      eligible.find(
        (g) =>
          g.id === merchantConfig.routing.backupGatewayId && g.id !== selected.id
      ) ??
      eligible.find((g) => g.id === failoverCfg.backupGatewayId && g.id !== selected.id) ??
      eligible.find((g) => g.id !== selected.id)

    if (backup) {
      finalGateway = backup
      responseTimeMs += backup.avgLatencyMs
      failoverHistory.push(
        `Failover from ${selected.name} to ${backup.name} (Retry #${retryCount})`
      )
      recordFailoverEvent({
        fromGateway: selected.name,
        toGateway: backup.name,
        reason: 'Simulated primary gateway failure in Routing Simulator',
        retryAttempt: retryCount,
        circuitStateAfter: circuitAfter,
        recovered: true,
      })

      executionTimeline.push({
        step: 'Retry / Failover',
        status: 'retried',
        detail: `Rerouted to backup gateway ${backup.name} (${backup.avgLatencyMs} ms).`,
        timestamp: new Date(now.getTime() + 450).toISOString(),
        durationMs: backup.avgLatencyMs,
      })
    } else {
      finalStatus = 'Payment Failed'
      failoverHistory.push(`Failover failed: no backup gateway available.`)
    }
  } else {
    executionTimeline.push({
      step: 'Gateway Response',
      status: 'completed',
      detail: `${selected.name} approved simulated transaction in ${selected.avgLatencyMs} ms.`,
      timestamp: new Date(now.getTime() + 95 + selected.avgLatencyMs).toISOString(),
      durationMs: selected.avgLatencyMs,
    })
  }

  const processingFeeMinor =
    Math.round((input.amountMinor * finalGateway.feePercent) / 100) +
    finalGateway.flatFeeMinor

  executionTimeline.push({
    step: 'Final Transaction Result',
    status: finalStatus === 'Payment Successful' ? 'completed' : 'failed',
    detail:
      finalStatus === 'Payment Successful'
        ? `Completed via ${finalGateway.name} (Fee: ${(processingFeeMinor / 100).toFixed(2)} ${input.currency}).`
        : 'Transaction failed after exhausting failover options.',
    timestamp: new Date(now.getTime() + 120 + responseTimeMs).toISOString(),
    durationMs: 25,
  })

  // Update gateway transaction counter
  updateGateway(finalGateway.id, {
    totalTransactions: finalGateway.totalTransactions + 1,
  })

  // Persist into Phase 4 Simulated Transactions ledger
  const existingIds = new Set(existingTxns.map((t) => t.id))
  let txnId = `TXN-SIM-${Math.floor(1000 + Math.random() * 9000)}`
  while (existingIds.has(txnId)) {
    txnId = `TXN-SIM-${Math.floor(1000 + Math.random() * 9000)}`
  }
  const finalRefId = providedRef || `REF-RT-${Date.now().toString().slice(-6)}`
  const newTxn: SimulatedTransaction = {
    id: txnId,
    referenceId: finalRefId,
    merchantId: input.merchantId,
    merchantName: input.merchantName,
    amountMinor: input.amountMinor,
    currency: input.currency,
    paymentMethod: input.paymentMethod,
    methodMetadataLabel: METHOD_METADATA_LABELS[input.paymentMethod],
    gateway: mapToPhase4GatewayId(finalGateway.name),
    status: finalStatus,
    statusCategory: getLifecycleCategory(finalStatus),
    createdAt: now.toISOString(),
    completedAt: new Date(now.getTime() + responseTimeMs).toISOString(),
    processingDurationMs: responseTimeMs,
    gatewayResponseCode:
      finalStatus === 'Payment Successful' ? 'GW_200_APPROVED' : 'GW_502_FAILOVER_FAILED',
    failureReason:
      finalStatus === 'Payment Failed'
        ? 'Simulated primary failure with no available backup.'
        : undefined,
    lifecycleTimeline: [
      {
        id: `${txnId}-evt-1`,
        stage: 'Payment Initiated',
        category: 'pending',
        title: 'Payment Initiated',
        description: `Routed via ${effectiveStrategy} strategy.`,
        timestamp: now.toISOString(),
        durationMs: 20,
      },
      {
        id: `${txnId}-evt-2`,
        stage: 'Gateway Selection',
        category: 'processing',
        title: 'Gateway Selection',
        description: `Original: ${originalGatewayName} → Final: ${finalGateway.name}.`,
        timestamp: new Date(now.getTime() + 60).toISOString(),
        durationMs: 40,
      },
      {
        id: `${txnId}-evt-3`,
        stage: finalStatus,
        category: getLifecycleCategory(finalStatus),
        title: finalStatus,
        description:
          finalStatus === 'Payment Successful'
            ? `Settled via ${finalGateway.name}.`
            : 'Failed after failover attempt.',
        timestamp: new Date(now.getTime() + responseTimeMs).toISOString(),
        durationMs: responseTimeMs,
      },
    ],
    refundedAmountMinor: 0,
    isSimulated: true,
    originalGateway: originalGatewayName,
    finalGateway: finalGateway.name,
    routingStrategy: effectiveStrategy,
    matchedRules: matchedRules.filter((r) => r.matched).map((r) => r.ruleName),
    retryCount,
    failoverHistory,
    processingFeeMinor,
  }

  saveTransactionsToStorage([newTxn, ...existingTxns])

  const decisionResult: RoutingDecisionResult = {
    id: `rt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    strategyUsed: effectiveStrategy,
    selectedGatewayId: finalGateway.id,
    selectedGatewayName: finalGateway.name,
    originalGatewayName,
    finalGatewayName: finalGateway.name,
    rejectedGateways,
    matchedRules,
    gatewayScores,
    retryCount,
    failoverHistory,
    executionTimeline,
    finalStatus,
    processingFeeMinor,
    responseTimeMs,
    explanation: `${selectionReason} ${
      failoverHistory.length > 0 ? failoverHistory.join(' ') : ''
    }`.trim(),
    timestamp: now.toISOString(),
  }

  appendRoutingHistory({
    ...decisionResult,
    merchantId: input.merchantId,
    merchantName: input.merchantName,
    amountMinor: input.amountMinor,
    currency: input.currency,
    paymentMethod: input.paymentMethod,
    referenceId: finalRefId,
    transactionId: txnId,
  })

  return decisionResult
}
