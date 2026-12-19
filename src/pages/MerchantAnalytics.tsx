import { useMemo, useState } from 'react'
import { Download, Inbox } from 'lucide-react'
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
import type { AnalyticsDateWindow } from '../utils/analyticsHelpers'
import {
  buildMerchantAnalyticsCsv,
  getMerchantAnalytics,
} from '../services/merchantAnalyticsService'
import { getMerchants } from '../services/merchantService'
import { formatInrFromPaise } from '../utils/currency'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#9333ea', '#06b6d4']

export default function MerchantAnalytics() {
  const [merchantId, setMerchantId] = useState<'ALL' | string>('ALL')
  const [dateWindow, setDateWindow] = useState<AnalyticsDateWindow>('30d')
  const [customFrom, setCustomFrom] = useState('2026-12-01')
  const [customTo, setCustomTo] = useState('2026-12-31')

  const merchants = useMemo(() => getMerchants(), [])
  const summary = useMemo(
    () =>
      getMerchantAnalytics({
        merchantId,
        dateWindow,
        customFrom,
        customTo,
      }),
    [merchantId, dateWindow, customFrom, customTo]
  )

  const handleExportCsv = () => {
    const csv = buildMerchantAnalyticsCsv(summary.filteredTransactions)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `payroute_merchant_analytics_${merchantId}_${dateWindow}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Merchant Analytics"
          description="Analyze merchant transaction volume, refund volume, gateway mix, and success rates."
        />
        <button
          type="button"
          disabled={summary.filteredTransactions.length === 0}
          onClick={handleExportCsv}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          Export Simulated CSV
        </button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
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
                className="rounded border border-surface-300 px-2 py-1.5"
              />
              <span>to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded border border-surface-300 px-2 py-1.5"
              />
            </div>
          )}

          <select
            value={merchantId}
            onChange={(e) => setMerchantId(e.target.value)}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            <option value="ALL">All Merchants</option>
            {merchants.map((m) => (
              <option key={m.merchantId} value={m.merchantId}>
                {m.merchantName} ({m.merchantId})
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <Card className="p-4">
          <p className="text-[11px] text-navy-500">Total Txns</p>
          <p className="mt-1 text-lg font-bold text-navy-900">
            {summary.totalTransactions}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-navy-500">Successful</p>
          <p className="mt-1 text-lg font-bold text-success-700">
            {summary.successfulTransactions}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-navy-500">Failed</p>
          <p className="mt-1 text-lg font-bold text-danger-700">
            {summary.failedTransactions}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-navy-500">Txn Volume</p>
          <p className="mt-1 text-base font-bold text-navy-900">
            {formatInrFromPaise(summary.totalVolumeMinor)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-navy-500">Refund Volume</p>
          <p className="mt-1 text-base font-bold text-purple-700">
            {formatInrFromPaise(summary.refundVolumeMinor)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-navy-500">Avg Txn Value</p>
          <p className="mt-1 text-base font-bold text-navy-900">
            {formatInrFromPaise(summary.avgTransactionValueMinor)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-navy-500">Success Rate</p>
          <p className="mt-1 text-lg font-bold text-primary-700">
            {summary.successRate}%
          </p>
        </Card>
      </div>

      {summary.filteredTransactions.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-14 text-center">
          <Inbox className="h-9 w-9 text-navy-300" />
          <p className="mt-2 text-sm font-semibold text-navy-900">
            No transactions match the selected merchant & date range
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              Daily Transaction Trend
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary.dailyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#627d98' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#627d98' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="volumeMajor"
                    name="Volume"
                    stroke="#4f46e5"
                    fill="#eef2ff"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              Gateway Distribution
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.gatewayDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="gateway" tick={{ fontSize: 10, fill: '#627d98' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#627d98' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Txns" fill="#4f46e5" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              Payment Method Distribution
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.methodDistribution}
                    dataKey="count"
                    nameKey="method"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={72}
                  >
                    {summary.methodDistribution.map((entry, idx) => (
                      <Cell
                        key={entry.method}
                        fill={COLORS[idx % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
