import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Inbox } from 'lucide-react'
import type { SimulationPaymentMethod } from '../types'
import { getGateways } from '../services/gatewayService'
import { getTransactions } from '../services/simulationService'
import { getFailoverEvents } from '../services/failoverEngine'
import {
  filterGatewayMetrics,
  type AnalyticsDateWindow,
} from '../utils/analyticsHelpers'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'

export default function GatewayAnalytics() {
  const [dateWindow, setDateWindow] = useState<AnalyticsDateWindow>('30d')
  const [selectedProvider, setSelectedProvider] = useState<string>('ALL')
  const [methodFilter, setMethodFilter] = useState<'ALL' | SimulationPaymentMethod>('ALL')

  const gateways = useMemo(() => getGateways(), [])
  const allTransactions = useMemo(() => getTransactions(), [])
  const failoverEvents = useMemo(() => getFailoverEvents(), [])

  const { filteredTransactions, rows: metricRows } = useMemo(
    () =>
      filterGatewayMetrics(gateways, allTransactions, {
        dateWindow,
        selectedProvider,
        paymentMethod: methodFilter,
      }),
    [gateways, allTransactions, dateWindow, selectedProvider, methodFilter]
  )

  const totalTxns = useMemo(
    () => metricRows.reduce((s, r) => s + r.transactions, 0),
    [metricRows]
  )

  const activeRowsWithData = useMemo(
    () => metricRows.filter((r) => r.transactions > 0),
    [metricRows]
  )

  const avgSuccessRate = useMemo(() => {
    if (activeRowsWithData.length === 0) return '0.0'
    return (
      activeRowsWithData.reduce((s, r) => s + r.successRate, 0) /
      activeRowsWithData.length
    ).toFixed(1)
  }, [activeRowsWithData])

  const avgFeePercent = useMemo(() => {
    if (metricRows.length === 0) return '0.00'
    return (
      metricRows.reduce((s, r) => s + r.feePercent, 0) / metricRows.length
    ).toFixed(2)
  }, [metricRows])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Gateway Performance Analytics"
          description="Compare simulated gateway volume, success/failure rates, response times, and processing fees from filtered transactions."
        />
        <span className="inline-flex w-fit items-center rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          Simulated Analytics · {dateWindow.toUpperCase()} · {methodFilter}
        </span>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-50 p-1">
            {(['today', '7d', '30d', '90d'] as const).map((w) => (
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
                {w === 'today' ? 'Today' : `Last ${w}`}
              </button>
            ))}
          </div>

          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
            aria-label="Filter by gateway provider"
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            <option value="ALL">All Gateways</option>
            {gateways.map((g) => (
              <option key={g.id} value={g.provider}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) =>
              setMethodFilter(e.target.value as 'ALL' | SimulationPaymentMethod)
            }
            aria-label="Filter by payment method"
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            <option value="ALL">All Payment Methods</option>
            <option value="UPI">UPI</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
            <option value="Net Banking">Net Banking</option>
            <option value="Wallet">Wallet</option>
          </select>

          <span className="ml-auto text-navy-500">
            Matching simulated txns: <strong>{filteredTransactions.length}</strong>
          </span>
        </div>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-navy-500">Filtered Gateway Volume</p>
          <p className="mt-1 text-xl font-bold text-navy-900">
            {totalTxns} txn{totalTxns === 1 ? '' : 's'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Filtered Success Rate</p>
          <p className="mt-1 text-xl font-bold text-success-700">
            {avgSuccessRate}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Avg Configured Fee</p>
          <p className="mt-1 text-xl font-bold text-navy-900">
            {avgFeePercent}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Recorded Failover Events</p>
          <p className="mt-1 text-xl font-bold text-warning-700">
            {failoverEvents.length}
          </p>
        </Card>
      </div>

      {/* Charts or Empty State */}
      {totalTxns === 0 ? (
        <Card className="flex flex-col items-center justify-center py-14 text-center">
          <Inbox className="h-10 w-10 text-navy-300" />
          <h3 className="mt-3 text-sm font-semibold text-navy-900">
            No matching simulated gateway transactions
          </h3>
          <p className="mt-1 text-xs text-navy-500">
            Try switching the date window or selecting All Payment Methods.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-navy-900">
              Filtered Gateway Success vs Failure Rate (%)
            </h3>
            <p className="mb-3 text-xs text-navy-500">
              Recalculated from {totalTxns} filtered simulated transaction
              {totalTxns === 1 ? '' : 's'}
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metricRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="provider" tick={{ fontSize: 11, fill: '#627d98' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="successRate"
                    name="Success (%)"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="failureRate"
                    name="Failure (%)"
                    fill="#ef4444"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-navy-900">
              Filtered Txn Volume & Avg Latency (ms)
            </h3>
            <p className="mb-3 text-xs text-navy-500">
              Transaction count and processing latency per gateway
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metricRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="provider" tick={{ fontSize: 11, fill: '#627d98' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="transactions"
                    name="Transactions"
                    fill="#4f46e5"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="avgLatencyMs"
                    name="Avg Latency (ms)"
                    fill="#9333ea"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
