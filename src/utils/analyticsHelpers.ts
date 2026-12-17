import type {
  GatewayId,
  ManagedGateway,
  PaymentLifecycleStage,
  SimulatedTransaction,
  SimulationPaymentMethod,
} from '../types'

export type AnalyticsDateWindow = 'today' | '7d' | '30d' | '90d' | 'custom'

export interface AnalyticsFilterInput {
  dateWindow: AnalyticsDateWindow
  customFrom?: string
  customTo?: string
  paymentMethod?: 'ALL' | SimulationPaymentMethod
  gateway?: 'ALL' | GatewayId
  status?: 'ALL' | PaymentLifecycleStage
  merchantId?: 'ALL' | string
}

function getWindowStartIso(window: AnalyticsDateWindow, referenceDate: Date): string {
  const d = new Date(referenceDate)
  d.setHours(0, 0, 0, 0)
  if (window === 'today') {
    return d.toISOString().slice(0, 10)
  }
  const days = window === '7d' ? 7 : window === '30d' ? 30 : 90
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

export function filterTransactionsForAnalytics(
  transactions: SimulatedTransaction[],
  filters: AnalyticsFilterInput
): SimulatedTransaction[] {
  const refDate =
    transactions.length > 0
      ? new Date(
          transactions
            .map((t) => t.createdAt)
            .sort((a, b) => b.localeCompare(a))[0]
        )
      : new Date()

  const startIso =
    filters.dateWindow === 'custom'
      ? filters.customFrom ?? ''
      : getWindowStartIso(filters.dateWindow, refDate)
  const endIso =
    filters.dateWindow === 'custom' ? filters.customTo ?? '' : ''

  return transactions.filter((t) => {
    const txnDate = t.createdAt.slice(0, 10)
    if (startIso && txnDate < startIso) return false
    if (endIso && txnDate > endIso) return false
    if (
      filters.paymentMethod &&
      filters.paymentMethod !== 'ALL' &&
      t.paymentMethod !== filters.paymentMethod
    ) {
      return false
    }
    if (filters.gateway && filters.gateway !== 'ALL' && t.gateway !== filters.gateway) {
      return false
    }
    if (filters.status && filters.status !== 'ALL' && t.status !== filters.status) {
      return false
    }
    if (
      filters.merchantId &&
      filters.merchantId !== 'ALL' &&
      t.merchantId !== filters.merchantId
    ) {
      return false
    }
    return true
  })
}

export interface FilteredGatewayMetricRow {
  id: string
  name: string
  provider: string
  transactions: number
  successCount: number
  failedCount: number
  successRate: number
  failureRate: number
  avgLatencyMs: number
  feePercent: number
  healthScore: number
  totalFeeMajor: number
}

function mapManagedGatewayToDefaultPhase4Id(gw: ManagedGateway): GatewayId | null {
  if (gw.id === 'gw-razorpay') return 'Gateway A'
  if (gw.id === 'gw-stripe') return 'Gateway B'
  if (gw.id === 'gw-cashfree') return 'Gateway C'
  return null
}

export function filterGatewayMetrics(
  gateways: ManagedGateway[],
  transactions: SimulatedTransaction[],
  options: {
    dateWindow: AnalyticsDateWindow
    selectedProvider: string
    paymentMethod: 'ALL' | SimulationPaymentMethod
  }
): {
  filteredTransactions: SimulatedTransaction[]
  rows: FilteredGatewayMetricRow[]
} {
  const filteredTransactions = filterTransactionsForAnalytics(transactions, {
    dateWindow: options.dateWindow,
    paymentMethod: options.paymentMethod,
  })

  const activeGateways =
    options.selectedProvider === 'ALL'
      ? gateways
      : gateways.filter((g) => g.provider === options.selectedProvider)

  const rows: FilteredGatewayMetricRow[] = activeGateways.map((gw) => {
    const mappedPhase4Gw = mapManagedGatewayToDefaultPhase4Id(gw)
    const gwTxns = filteredTransactions.filter(
      (t) =>
        t.finalGateway === gw.name ||
        (!t.finalGateway && mappedPhase4Gw !== null && t.gateway === mappedPhase4Gw)
    )
    const count = gwTxns.length
    const successCount = gwTxns.filter(
      (t) =>
        t.status === 'Payment Successful' ||
        t.status === 'Refund Initiated' ||
        t.status === 'Refund Completed'
    ).length
    const failedCount = gwTxns.filter(
      (t) => t.status === 'Payment Failed' || t.status === 'Payment Timeout'
    ).length

    const successRate = count > 0 ? Number(((successCount / count) * 100).toFixed(1)) : 0
    const failureRate = count > 0 ? Number(((failedCount / count) * 100).toFixed(1)) : 0
    const avgLatencyMs =
      count > 0
        ? Math.round(
            gwTxns.reduce((s, t) => s + t.processingDurationMs, 0) / count
          )
        : 0
    const totalFeeMajor = Number(
      gwTxns
        .reduce((s, t) => s + ((t.amountMinor / 100) * gw.feePercent) / 100, 0)
        .toFixed(2)
    )

    return {
      id: gw.id,
      name: gw.name,
      provider: gw.provider,
      transactions: count,
      successCount,
      failedCount,
      successRate,
      failureRate,
      avgLatencyMs,
      feePercent: gw.feePercent,
      healthScore: gw.healthScore,
      totalFeeMajor,
    }
  })

  return { filteredTransactions, rows }
}
