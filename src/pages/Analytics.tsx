import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Inbox } from 'lucide-react'
import type {
  GatewayId,
  PaymentLifecycleStage,
  SimulationPaymentMethod,
} from '../types'
import { getTransactions } from '../services/simulationService'
import { getMerchants } from '../services/merchantService'
import { ALL_LIFECYCLE_STAGES } from '../utils/lifecycleHelpers'
import {
  filterTransactionsForAnalytics,
  type AnalyticsDateWindow,
} from '../utils/analyticsHelpers'
import { formatInrFromPaise } from '../utils/currency'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'

const CHART_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#9333ea', '#ef4444', '#627d98']

export default function Analytics() {
  const [dateWindow, setDateWindow] = useState<AnalyticsDateWindow>('30d')
  const [customFrom, setCustomFrom] = useState('2026-12-01')
  const [customTo, setCustomTo] = useState('2026-12-31')
  const [methodFilter, setMethodFilter] = useState<'ALL' | SimulationPaymentMethod>('ALL')
  const [gatewayFilter, setGatewayFilter] = useState<'ALL' | GatewayId>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentLifecycleStage>('ALL')
  const [merchantFilter, setMerchantFilter] = useState<string>('ALL')

  const allTransactions = useMemo(() => getTransactions(), [])
  const merchants = useMemo(() => getMerchants(), [])

  const filtered = useMemo(
    () =>
      filterTransactionsForAnalytics(allTransactions, {
        dateWindow,
        customFrom,
        customTo,
        paymentMethod: methodFilter,
        gateway: gatewayFilter,
        status: statusFilter,
        merchantId: merchantFilter,
      }),
    [
      allTransactions,
      dateWindow,
      customFrom,
      customTo,
      methodFilter,
      gatewayFilter,
      statusFilter,
      merchantFilter,
    ]
  )

  const metrics = useMemo(() => {
    const totalCount = filtered.length
    const totalVolumeMinor = filtered.reduce((s, t) => s + t.amountMinor, 0)
    const successCount = filtered.filter(
      (t) =>
        t.status === 'Payment Successful' ||
        t.status === 'Refund Initiated' ||
        t.status === 'Refund Completed'
    ).length
    const failedCount = filtered.filter(
      (t) => t.status === 'Payment Failed' || t.status === 'Payment Timeout'
    ).length
    const successRate =
      totalCount > 0 ? ((successCount / totalCount) * 100).toFixed(1) : '0.0'
    const avgDurationMs =
      totalCount > 0
        ? Math.round(
            filtered.reduce((s, t) => s + t.processingDurationMs, 0) / totalCount
          )
        : 0

    return {
      totalCount,
      totalVolumeMinor,
      successCount,
      failedCount,
      successRate,
      avgDurationMs,
    }
  }, [filtered])

  const dailySeries = useMemo(() => {
    const map = new Map<
      string,
      { date: string; volume: number; count: number; success: number; failed: number }
    >()
    for (const t of filtered) {
      const date = t.createdAt.slice(0, 10)
      const prev = map.get(date) ?? {
        date,
        volume: 0,
        count: 0,
        success: 0,
        failed: 0,
      }
      const isSuccess =
        t.status === 'Payment Successful' ||
        t.status === 'Refund Initiated' ||
        t.status === 'Refund Completed'
      const isFailed =
        t.status === 'Payment Failed' || t.status === 'Payment Timeout'
      map.set(date, {
        date,
        volume: prev.volume + Math.round(t.amountMinor / 100),
        count: prev.count + 1,
        success: prev.success + (isSuccess ? 1 : 0),
        failed: prev.failed + (isFailed ? 1 : 0),
      })
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
  }, [filtered])

  const methodDistribution = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of filtered) {
      map.set(t.paymentMethod, (map.get(t.paymentMethod) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const gatewayComparison = useMemo(() => {
    const gws: GatewayId[] = ['Gateway A', 'Gateway B', 'Gateway C']
    return gws.map((gw) => {
      const list = filtered.filter((t) => t.gateway === gw)
      const ok = list.filter(
        (t) =>
          t.status === 'Payment Successful' ||
          t.status === 'Refund Initiated' ||
          t.status === 'Refund Completed'
      ).length
      return {
        gateway: gw,
        total: list.length,
        successRate: list.length > 0 ? Number(((ok / list.length) * 100).toFixed(1)) : 0,
      }
    })
  }, [filtered])

  const statusDistribution = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of filtered) {
      map.set(t.status, (map.get(t.status) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([status, count]) => ({ status, count }))
  }, [filtered])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <PageHeader
          title="Analytics"
          description="Deep-dive simulated payment volume, success rates, gateway performance, and method trends."
        />
        <span className="inline-flex w-fit items-center rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          Simulated Transaction Analytics
        </span>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-surface-300 bg-surface-50 p-1">
            {(['today', '7d', '30d', '90d', 'custom'] as AnalyticsDateWindow[]).map(
              (w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setDateWindow(w)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    dateWindow === w
                      ? 'bg-primary-600 text-white'
                      : 'text-navy-600 hover:bg-surface-100'
                  }`}
                >
                  {w === 'today'
                    ? 'Today'
                    : w === 'custom'
                      ? 'Custom'
                      : `Last ${w}`}
                </button>
              )
            )}
          </div>

          {dateWindow === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-md border border-surface-300 px-2 py-1.5"
              />
              <span>to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-md border border-surface-300 px-2 py-1.5"
              />
            </div>
          )}

          <select
            value={methodFilter}
            onChange={(e) =>
              setMethodFilter(e.target.value as 'ALL' | SimulationPaymentMethod)
            }
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            <option value="ALL">All Payment Methods</option>
            <option value="UPI">UPI</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
            <option value="Net Banking">Net Banking</option>
            <option value="Wallet">Wallet</option>
          </select>

          <select
            value={gatewayFilter}
            onChange={(e) => setGatewayFilter(e.target.value as 'ALL' | GatewayId)}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            <option value="ALL">All Gateways</option>
            <option value="Gateway A">Gateway A</option>
            <option value="Gateway B">Gateway B</option>
            <option value="Gateway C">Gateway C</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | PaymentLifecycleStage)
            }
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            <option value="ALL">All Statuses</option>
            {ALL_LIFECYCLE_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={merchantFilter}
            onChange={(e) => setMerchantFilter(e.target.value)}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            <option value="ALL">All Merchants</option>
            {merchants.map((m) => (
              <option key={m.merchantId} value={m.merchantId}>
                {m.merchantName}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* 6 Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Card className="p-4">
          <p className="text-xs text-navy-500">Total Payment Volume</p>
          <p className="mt-1 text-lg font-bold text-navy-900">
            {formatInrFromPaise(metrics.totalVolumeMinor)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Total Transactions</p>
          <p className="mt-1 text-lg font-bold text-navy-900">
            {metrics.totalCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Successful Transactions</p>
          <p className="mt-1 text-lg font-bold text-success-700">
            {metrics.successCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Failed Transactions</p>
          <p className="mt-1 text-lg font-bold text-danger-700">
            {metrics.failedCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Payment Success Rate</p>
          <p className="mt-1 text-lg font-bold text-primary-700">
            {metrics.successRate}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Avg Processing Time</p>
          <p className="mt-1 font-mono text-lg font-bold text-navy-900">
            {metrics.avgDurationMs} ms
          </p>
        </Card>
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-14 text-center">
          <Inbox className="h-10 w-10 text-navy-300" />
          <h3 className="mt-3 text-sm font-semibold text-navy-900">
            No transactions match selected analytics filters
          </h3>
          <p className="mt-1 text-xs text-navy-500">
            Adjust the date window, gateway, method, or merchant filter.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Payment Volume Trend */}
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              1. Payment Volume Trend
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#627d98' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="volume"
                    name="Volume"
                    stroke="#4f46e5"
                    fill="#eef2ff"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 2. Transaction Success vs Failure */}
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              2. Transaction Success vs Failure
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#627d98' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="success" name="Success" fill="#10b981" />
                  <Bar dataKey="failed" name="Failed" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 3. Payment Method Distribution */}
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              3. Payment Method Distribution
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={methodDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                  >
                    {methodDistribution.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 4. Gateway Performance Comparison */}
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              4. Gateway Performance Comparison (Success Rate %)
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gatewayComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="gateway" tick={{ fontSize: 11, fill: '#627d98' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip />
                  <Bar dataKey="successRate" name="Success Rate (%)" fill="#4f46e5" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 5. Transaction Status Distribution */}
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              5. Transaction Status Distribution
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="status" tick={{ fontSize: 10, fill: '#627d98' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Transactions" fill="#9333ea" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 6. Daily Transaction Volume */}
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              6. Daily Transaction Count
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#627d98' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Txns" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
