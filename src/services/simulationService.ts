import type {
  GatewayId,
  PaymentLifecycleStage,
  SimulatedTransaction,
  SimulationOutcome,
  SimulationRequest,
  SimulationResult,
  TransactionFilterCriteria,
  TransactionLifecycleEvent,
} from '../types'
import {
  INITIAL_SIMULATED_TRANSACTIONS,
  METHOD_METADATA_LABELS,
  SIMULATION_GATEWAYS,
} from '../data/simulationMockData'
import { getLifecycleCategory } from '../utils/lifecycleHelpers'

const TRANSACTIONS_STORAGE_KEY = 'payroute_simulated_transactions_v1'

function safeReadStorage(): SimulatedTransaction[] {
  try {
    const raw = window.localStorage.getItem(TRANSACTIONS_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(
        TRANSACTIONS_STORAGE_KEY,
        JSON.stringify(INITIAL_SIMULATED_TRANSACTIONS)
      )
      return [...INITIAL_SIMULATED_TRANSACTIONS]
    }
    const parsed = JSON.parse(raw) as SimulatedTransaction[]
    return Array.isArray(parsed) ? parsed : [...INITIAL_SIMULATED_TRANSACTIONS]
  } catch {
    return [...INITIAL_SIMULATED_TRANSACTIONS]
  }
}

export function saveTransactionsToStorage(transactions: SimulatedTransaction[]): void {
  try {
    window.localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions))
  } catch {
    // Ignore storage quota errors in simulated mode
  }
}

export function getTransactions(
  filters?: TransactionFilterCriteria
): SimulatedTransaction[] {
  const all = safeReadStorage()
  if (!filters) {
    return all
  }

  const searchLower = (filters.search ?? '').trim().toLowerCase()

  return all.filter((txn) => {
    if (searchLower) {
      const matchesSearch =
        txn.id.toLowerCase().includes(searchLower) ||
        txn.referenceId.toLowerCase().includes(searchLower) ||
        txn.merchantName.toLowerCase().includes(searchLower) ||
        txn.gatewayResponseCode.toLowerCase().includes(searchLower)
      if (!matchesSearch) return false
    }

    if (filters.status && filters.status !== 'ALL' && txn.status !== filters.status) {
      return false
    }

    if (filters.gateway && filters.gateway !== 'ALL' && txn.gateway !== filters.gateway) {
      return false
    }

    if (
      filters.paymentMethod &&
      filters.paymentMethod !== 'ALL' &&
      txn.paymentMethod !== filters.paymentMethod
    ) {
      return false
    }

    const txnDate = txn.createdAt.slice(0, 10)
    if (filters.dateFrom && txnDate < filters.dateFrom) {
      return false
    }
    if (filters.dateTo && txnDate > filters.dateTo) {
      return false
    }

    return true
  })
}

export function getTransactionById(id: string): SimulatedTransaction | undefined {
  return safeReadStorage().find((t) => t.id === id)
}

export function resolveSmartGateway(
  preferred: GatewayId | 'AUTO',
  paymentMethod: SimulationRequest['paymentMethod']
): { gateway: GatewayId; reason: string } {
  if (preferred !== 'AUTO') {
    return {
      gateway: preferred,
      reason: `Manual preferred gateway (${preferred}) selected in simulator.`,
    }
  }

  switch (paymentMethod) {
    case 'UPI':
      return {
        gateway: 'Gateway A',
        reason: 'Smart router selected Gateway A (lowest latency for UPI).',
      }
    case 'Credit Card':
    case 'Net Banking':
      return {
        gateway: 'Gateway B',
        reason: `Smart router selected Gateway B (highest success rate for ${paymentMethod}).`,
      }
    default:
      return {
        gateway: 'Gateway C',
        reason: `Smart router selected Gateway C (optimized for ${paymentMethod}).`,
      }
  }
}

const OUTCOME_CONFIG: Record<
  SimulationOutcome,
  {
    stage: PaymentLifecycleStage
    responseCode: string
    failureReason?: string
    durationMs: number
  }
> = {
  Success: {
    stage: 'Payment Successful',
    responseCode: 'GW_200_APPROVED',
    durationMs: 360,
  },
  Failure: {
    stage: 'Payment Failed',
    responseCode: 'GW_402_DECLINED',
    failureReason: 'Simulated issuer decline during authorization check.',
    durationMs: 490,
  },
  Pending: {
    stage: 'Payment Pending',
    responseCode: 'GW_202_PENDING_ACK',
    durationMs: 580,
  },
  Timeout: {
    stage: 'Payment Timeout',
    responseCode: 'GW_504_TIMEOUT',
    failureReason: 'Simulated upstream gateway exceeded 1800ms SLA timeout.',
    durationMs: 1850,
  },
}

export function createSimulatedPayment(request: SimulationRequest): SimulationResult {
  const existing = safeReadStorage()
  const { gateway, reason } = resolveSmartGateway(
    request.preferredGateway,
    request.paymentMethod
  )
  const gatewayMeta = SIMULATION_GATEWAYS.find((g) => g.id === gateway)
  const outcomeCfg = OUTCOME_CONFIG[request.outcome]

  const now = new Date()
  const t0 = now.toISOString()
  const t1 = new Date(now.getTime() + 50).toISOString()
  const t2 = new Date(now.getTime() + 110).toISOString()
  const t3 = new Date(now.getTime() + 260).toISOString()
  const totalMs = (gatewayMeta?.baseLatencyMs ?? 320) + (outcomeCfg.durationMs - 320)
  const finalMs = Math.max(240, totalMs)
  const t4 = new Date(now.getTime() + finalMs).toISOString()

  const txnId = `TXN-SIM-${Math.floor(1000 + Math.random() * 9000)}`
  const timeline: TransactionLifecycleEvent[] = [
    {
      id: `${txnId}-evt-1`,
      stage: 'Payment Initiated',
      category: getLifecycleCategory('Payment Initiated'),
      title: 'Payment Initiated',
      description: `Simulated ${request.currency} payment request received for ${request.merchantName}.`,
      timestamp: t0,
      durationMs: 50,
    },
    {
      id: `${txnId}-evt-2`,
      stage: 'Payment Validated',
      category: getLifecycleCategory('Payment Validated'),
      title: 'Payment Validated',
      description: `Validated amount, currency (${request.currency}), and ${request.paymentMethod} metadata.`,
      timestamp: t1,
      durationMs: 60,
    },
    {
      id: `${txnId}-evt-3`,
      stage: 'Gateway Selection',
      category: getLifecycleCategory('Gateway Selection'),
      title: 'Gateway Selection',
      description: reason,
      timestamp: t2,
      durationMs: 150,
    },
    {
      id: `${txnId}-evt-4`,
      stage: 'Payment Processing',
      category: getLifecycleCategory('Payment Processing'),
      title: 'Payment Processing',
      description: `Communicating with simulated ${gateway} endpoint.`,
      timestamp: t3,
      durationMs: Math.max(80, finalMs - 260),
    },
    {
      id: `${txnId}-evt-5`,
      stage: outcomeCfg.stage,
      category: getLifecycleCategory(outcomeCfg.stage),
      title: outcomeCfg.stage,
      description: outcomeCfg.failureReason ?? `Gateway responded with ${outcomeCfg.responseCode}.`,
      timestamp: t4,
      durationMs: 40,
    },
  ]

  const transaction: SimulatedTransaction = {
    id: txnId,
    referenceId: request.referenceId.trim() || `REF-PR-${Date.now().toString().slice(-6)}`,
    merchantId: request.merchantId,
    merchantName: request.merchantName,
    amountMinor: request.amountMinor,
    currency: request.currency,
    paymentMethod: request.paymentMethod,
    methodMetadataLabel: METHOD_METADATA_LABELS[request.paymentMethod],
    gateway,
    status: outcomeCfg.stage,
    statusCategory: getLifecycleCategory(outcomeCfg.stage),
    createdAt: t0,
    completedAt: request.outcome === 'Pending' ? null : t4,
    processingDurationMs: finalMs,
    gatewayResponseCode: outcomeCfg.responseCode,
    failureReason: outcomeCfg.failureReason,
    lifecycleTimeline: timeline,
    refundedAmountMinor: 0,
    isSimulated: true,
  }

  saveTransactionsToStorage([transaction, ...existing])

  return {
    transaction,
    selectedGateway: gateway,
    routingReason: reason,
  }
}

export function updateTransactionStatus(
  transactionId: string,
  nextStage: PaymentLifecycleStage,
  eventDetail: string,
  extra?: Partial<Pick<SimulatedTransaction, 'refundedAmountMinor' | 'gatewayResponseCode'>>
): SimulatedTransaction | null {
  const all = safeReadStorage()
  const idx = all.findIndex((t) => t.id === transactionId)
  if (idx === -1) return null

  const current = all[idx]
  const nowIso = new Date().toISOString()
  const nextEvent: TransactionLifecycleEvent = {
    id: `${current.id}-evt-${current.lifecycleTimeline.length + 1}`,
    stage: nextStage,
    category: getLifecycleCategory(nextStage),
    title: nextStage,
    description: eventDetail,
    timestamp: nowIso,
    durationMs: 120,
  }

  const updated: SimulatedTransaction = {
    ...current,
    ...extra,
    status: nextStage,
    statusCategory: getLifecycleCategory(nextStage),
    completedAt: current.completedAt ?? nowIso,
    lifecycleTimeline: [...current.lifecycleTimeline, nextEvent],
  }

  const nextAll = [...all]
  nextAll[idx] = updated
  saveTransactionsToStorage(nextAll)
  return updated
}

export interface SimulationActivitySummary {
  totalPayments: number
  successfulPayments: number
  failedPayments: number
  pendingPayments: number
  successRate: number
  avgProcessingDurationMs: number
  volumeByDate: { date: string; volume: number; count: number }[]
  successVsFailureByGateway: { gateway: GatewayId; success: number; failed: number }[]
  methodDistribution: { method: string; count: number }[]
  gatewayDistribution: { gateway: GatewayId; count: number }[]
}

export function getSimulationActivitySummary(): SimulationActivitySummary {
  const txns = safeReadStorage()
  const totalPayments = txns.length
  const successfulPayments = txns.filter(
    (t) =>
      t.status === 'Payment Successful' ||
      t.status === 'Refund Initiated' ||
      t.status === 'Refund Completed'
  ).length
  const failedPayments = txns.filter(
    (t) => t.status === 'Payment Failed' || t.status === 'Payment Timeout'
  ).length
  const pendingPayments = txns.filter(
    (t) => t.status === 'Payment Pending' || t.status === 'Payment Initiated'
  ).length

  const successRate =
    totalPayments > 0 ? Number(((successfulPayments / totalPayments) * 100).toFixed(1)) : 0
  const avgProcessingDurationMs =
    totalPayments > 0
      ? Math.round(
          txns.reduce((acc, t) => acc + t.processingDurationMs, 0) / totalPayments
        )
      : 0

  const dateMap = new Map<string, { volume: number; count: number }>()
  for (const txn of txns) {
    const day = txn.createdAt.slice(0, 10)
    const prev = dateMap.get(day) ?? { volume: 0, count: 0 }
    dateMap.set(day, {
      volume: prev.volume + Math.round(txn.amountMinor / 100),
      count: prev.count + 1,
    })
  }
  const volumeByDate = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, volume: v.volume, count: v.count }))

  const gateways: GatewayId[] = ['Gateway A', 'Gateway B', 'Gateway C']
  const successVsFailureByGateway = gateways.map((gw) => {
    const gwTxns = txns.filter((t) => t.gateway === gw)
    return {
      gateway: gw,
      success: gwTxns.filter(
        (t) =>
          t.status === 'Payment Successful' ||
          t.status === 'Refund Initiated' ||
          t.status === 'Refund Completed'
      ).length,
      failed: gwTxns.filter(
        (t) => t.status === 'Payment Failed' || t.status === 'Payment Timeout'
      ).length,
    }
  })

  const methodMap = new Map<string, number>()
  for (const txn of txns) {
    methodMap.set(txn.paymentMethod, (methodMap.get(txn.paymentMethod) ?? 0) + 1)
  }
  const methodDistribution = Array.from(methodMap.entries()).map(([method, count]) => ({
    method,
    count,
  }))

  const gatewayDistribution = gateways.map((gw) => ({
    gateway: gw,
    count: txns.filter((t) => t.gateway === gw).length,
  }))

  return {
    totalPayments,
    successfulPayments,
    failedPayments,
    pendingPayments,
    successRate,
    avgProcessingDurationMs,
    volumeByDate,
    successVsFailureByGateway,
    methodDistribution,
    gatewayDistribution,
  }
}
