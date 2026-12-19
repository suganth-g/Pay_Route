import type { SimulatedTransaction } from '../types'
import {
  filterTransactionsForAnalytics,
  type AnalyticsDateWindow,
} from '../utils/analyticsHelpers'
import { getRefunds } from './refundService'
import { getTransactions } from './simulationService'

export interface MerchantAnalyticsSummary {
  totalTransactions: number
  successfulTransactions: number
  failedTransactions: number
  totalVolumeMinor: number
  refundVolumeMinor: number
  avgTransactionValueMinor: number
  successRate: number
  gatewayDistribution: { gateway: string; count: number; volumeMajor: number }[]
  methodDistribution: { method: string; count: number }[]
  dailyTrends: { date: string; volumeMajor: number; count: number }[]
  filteredTransactions: SimulatedTransaction[]
}

export function getMerchantAnalytics(options: {
  merchantId: 'ALL' | string
  dateWindow: AnalyticsDateWindow
  customFrom?: string
  customTo?: string
}): MerchantAnalyticsSummary {
  const allTxns = getTransactions()
  const filteredTransactions = filterTransactionsForAnalytics(allTxns, {
    dateWindow: options.dateWindow,
    customFrom: options.customFrom,
    customTo: options.customTo,
    merchantId: options.merchantId,
  })

  const totalTransactions = filteredTransactions.length
  const successfulTransactions = filteredTransactions.filter(
    (t) =>
      t.status === 'Payment Successful' ||
      t.status === 'Refund Initiated' ||
      t.status === 'Refund Completed'
  ).length
  const failedTransactions = filteredTransactions.filter(
    (t) => t.status === 'Payment Failed' || t.status === 'Payment Timeout'
  ).length

  const totalVolumeMinor = filteredTransactions.reduce(
    (sum, t) => sum + t.amountMinor,
    0
  )

  const txnIds = new Set(filteredTransactions.map((t) => t.id))
  const refundVolumeMinor = getRefunds()
    .filter((r) => txnIds.has(r.transactionId))
    .reduce((sum, r) => sum + r.refundAmountMinor, 0)

  const avgTransactionValueMinor =
    totalTransactions > 0 ? Math.round(totalVolumeMinor / totalTransactions) : 0
  const successRate =
    totalTransactions > 0
      ? Number(((successfulTransactions / totalTransactions) * 100).toFixed(1))
      : 0

  const gwMap = new Map<string, { count: number; volumeMajor: number }>()
  const methodMap = new Map<string, number>()
  const dayMap = new Map<string, { volumeMajor: number; count: number }>()

  for (const t of filteredTransactions) {
    const gwName = t.finalGateway ?? t.gateway
    const gwPrev = gwMap.get(gwName) ?? { count: 0, volumeMajor: 0 }
    gwMap.set(gwName, {
      count: gwPrev.count + 1,
      volumeMajor: gwPrev.volumeMajor + Math.round(t.amountMinor / 100),
    })

    methodMap.set(t.paymentMethod, (methodMap.get(t.paymentMethod) ?? 0) + 1)

    const day = t.createdAt.slice(0, 10)
    const dayPrev = dayMap.get(day) ?? { volumeMajor: 0, count: 0 }
    dayMap.set(day, {
      volumeMajor: dayPrev.volumeMajor + Math.round(t.amountMinor / 100),
      count: dayPrev.count + 1,
    })
  }

  return {
    totalTransactions,
    successfulTransactions,
    failedTransactions,
    totalVolumeMinor,
    refundVolumeMinor,
    avgTransactionValueMinor,
    successRate,
    gatewayDistribution: Array.from(gwMap.entries()).map(([gateway, v]) => ({
      gateway,
      count: v.count,
      volumeMajor: v.volumeMajor,
    })),
    methodDistribution: Array.from(methodMap.entries()).map(
      ([method, count]) => ({ method, count })
    ),
    dailyTrends: Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date, ...v })),
    filteredTransactions,
  }
}

export function buildMerchantAnalyticsCsv(
  transactions: SimulatedTransaction[]
): string {
  const header = [
    'Transaction ID',
    'Reference ID',
    'Merchant ID',
    'Merchant Name',
    'Amount',
    'Currency',
    'Payment Method',
    'Gateway',
    'Status',
    'Created At',
  ].join(',')

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`

  const rows = transactions.map((t) =>
    [
      escapeCsv(t.id),
      escapeCsv(t.referenceId),
      escapeCsv(t.merchantId),
      escapeCsv(t.merchantName),
      (t.amountMinor / 100).toFixed(2),
      t.currency,
      escapeCsv(t.paymentMethod),
      escapeCsv(t.finalGateway ?? t.gateway),
      escapeCsv(t.status),
      escapeCsv(t.createdAt),
    ].join(',')
  )

  return [header, ...rows].join('\n')
}
