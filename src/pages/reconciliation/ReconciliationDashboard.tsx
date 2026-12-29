import { useMemo, useRef, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Download, Eye, Play, RefreshCw, RotateCcw } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import MetricCardComponent from '../../components/ui/MetricCardComponent'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import ReconciliationSubNav from '../../components/reconciliation/ReconciliationSubNav'
import type { MetricCard } from '../../types'
import type { ReconciliationRunSummary } from '../../types/reconciliation'
import {
  getReconciliationRecords,
  getReconciliationSummary,
  recordsToCsv,
  resetReconciliationDemoData,
  runReconciliation,
} from '../../services/reconciliationService'
import {
  getDiscrepancies,
  resetDiscrepanciesDemoData,
} from '../../services/discrepancyService'
import { resetReconAuditLogs } from '../../services/reconciliationAuditService'
import {
  resetSettlementDemoData,
} from '../../services/settlementService'
import { resetSettlementBatchesDemoData } from '../../services/settlementBatchService'
import { formatCurrencyFromMinor } from '../../utils/currency'
import { triggerFileDownload } from '../../utils/downloadHelpers'

const STATUS_COLORS: Record<string, string> = {
  Matched: '#10b981',
  'Partially Matched': '#6366f1',
  Unmatched: '#ef4444',
  Mismatch: '#f59e0b',
  Duplicate: '#a855f7',
  'Under Review': '#f97316',
  Resolved: '#64748b',
}

export default function ReconciliationDashboard() {
  const [records, setRecords] = useState(() => getReconciliationRecords())
  const [discrepancies, setDiscrepancies] = useState(() => getDiscrepancies())
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [merchantFilter, setMerchantFilter] = useState('ALL')
  const [gatewayFilter, setGatewayFilter] = useState('ALL')
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [lastRun, setLastRun] = useState<ReconciliationRunSummary | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastSeqRef = useRef(0)

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    toastSeqRef.current += 1
    const id = toastSeqRef.current
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const merchants = useMemo(
    () =>
      Array.from(
        new Map(records.map((r) => [r.merchantId, r.merchantName])).entries()
      ).map(([id, name]) => ({ id, name })),
    [records]
  )

  const gateways = useMemo(
    () => Array.from(new Set(records.map((r) => r.gateway))).sort(),
    [records]
  )

  const filtered = useMemo(
    () =>
      records.filter((r) => {
        if (dateFrom && r.transactionDate < dateFrom) return false
        if (dateTo && r.transactionDate > dateTo) return false
        if (merchantFilter !== 'ALL' && r.merchantId !== merchantFilter) return false
        if (gatewayFilter !== 'ALL' && r.gateway !== gatewayFilter) return false
        return true
      }),
    [records, dateFrom, dateTo, merchantFilter, gatewayFilter]
  )

  const summary = useMemo(() => getReconciliationSummary(filtered), [filtered])
  const outstandingDiscs = useMemo(
    () =>
      discrepancies.filter((d) => d.status !== 'Resolved' && d.status !== 'Closed')
        .length,
    [discrepancies]
  )

  const metrics: MetricCard[] = [
    {
      id: 'rc-tx-amt',
      title: 'Total Transaction Amount',
      value: formatCurrencyFromMinor(summary.totalTxAmountMinor, 'INR'),
      change: `${summary.successfulPayments} successful`,
      changeType: 'positive',
      comparisonLabel: `${summary.failedPayments} failed (demo ledger)`,
      icon: 'IndianRupee',
    },
    {
      id: 'rc-stl-amt',
      title: 'Total Settlement Amount',
      value: formatCurrencyFromMinor(summary.totalSettlementAmountMinor, 'INR'),
      change: `Refunds ${formatCurrencyFromMinor(summary.totalRefundedMinor, 'INR')}`,
      changeType: 'neutral',
      comparisonLabel: 'Simulated amounts',
      icon: 'CheckCircle2',
    },
    {
      id: 'rc-accuracy',
      title: 'Reconciliation Accuracy',
      value: `${summary.accuracyPercent}%`,
      change: `${summary.matchedCount} matched`,
      changeType: summary.accuracyPercent >= 70 ? 'positive' : 'negative',
      comparisonLabel: `${summary.unmatchedCount} unmatched · ${summary.mismatchCount} mismatch`,
      icon: 'TrendingUp',
    },
    {
      id: 'rc-pending',
      title: 'Pending Reconciliation',
      value: formatCurrencyFromMinor(summary.pendingReconAmountMinor, 'INR'),
      change: `${outstandingDiscs} open discrepancies`,
      changeType: outstandingDiscs > 0 ? 'negative' : 'positive',
      comparisonLabel: `${summary.duplicateCount} duplicate entries`,
      icon: 'Clock',
    },
  ]

  const dailyComparison = useMemo(() => {
    const map = new Map<
      string,
      { date: string; transaction: number; settlement: number; success: number; failed: number }
    >()
    for (const r of filtered) {
      const prev = map.get(r.transactionDate) ?? {
        date: r.transactionDate.slice(5),
        transaction: 0,
        settlement: 0,
        success: 0,
        failed: 0,
      }
      prev.transaction += Math.round(r.transactionAmountMinor / 100)
      prev.settlement += Math.round(r.settlementAmountMinor / 100)
      if (r.status === 'Matched' || r.status === 'Partially Matched' || r.status === 'Resolved') {
        prev.success += 1
      } else {
        prev.failed += 1
      }
      map.set(r.transactionDate, prev)
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v)
  }, [filtered])

  const statusDistribution = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of filtered) {
      map.set(r.status, (map.get(r.status) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([status, count]) => ({
      status,
      count,
      color: STATUS_COLORS[status] ?? '#64748b',
    }))
  }, [filtered])

  const gatewayComparison = useMemo(() => {
    const map = new Map<string, { gateway: string; tx: number; settled: number }>()
    for (const r of filtered) {
      const prev = map.get(r.gateway) ?? { gateway: r.gateway, tx: 0, settled: 0 }
      prev.tx += Math.round(r.transactionAmountMinor / 100)
      prev.settled += Math.round(r.settlementAmountMinor / 100)
      map.set(r.gateway, prev)
    }
    return Array.from(map.values())
  }, [filtered])

  const monthlySummary = useMemo(
    () => [
      {
        month: 'Oct',
        tx: Math.round((summary.totalTxAmountMinor * 0.72) / 100),
        settled: Math.round((summary.totalSettlementAmountMinor * 0.7) / 100),
      },
      {
        month: 'Nov',
        tx: Math.round((summary.totalTxAmountMinor * 0.88) / 100),
        settled: Math.round((summary.totalSettlementAmountMinor * 0.86) / 100),
      },
      {
        month: 'Dec',
        tx: Math.round(summary.totalTxAmountMinor / 100),
        settled: Math.round(summary.totalSettlementAmountMinor / 100),
      },
    ],
    [summary]
  )

  const executeRecon = (previewOnly: boolean) => {
    setIsRunning(true)
    setProgress(25)
    window.setTimeout(() => {
      setProgress(70)
      window.setTimeout(() => {
        const result = runReconciliation({ previewOnly })
        setLastRun(result.summary)
        if (!previewOnly) {
          setRecords(getReconciliationRecords())
          setDiscrepancies(getDiscrepancies())
        }
        setProgress(100)
        setIsRunning(false)
        addToast(
          previewOnly
            ? `Preview complete: ${result.summary.totalProcessed} records (${result.summary.accuracyPercent}% accuracy).`
            : `Reconciliation ${result.summary.runId} complete: ${result.summary.newDiscrepanciesCreated} new discrepancies logged.`,
          'success'
        )
      }, 220)
    }, 180)
  }

  const handleResetDemo = () => {
    if (!window.confirm('Reset all simulated Phase 8 reconciliation and settlement data to demo defaults?')) {
      return
    }
    resetReconciliationDemoData()
    resetDiscrepanciesDemoData()
    resetSettlementDemoData()
    resetSettlementBatchesDemoData()
    resetReconAuditLogs()
    setRecords(getReconciliationRecords())
    setDiscrepancies(getDiscrepancies())
    setLastRun(null)
    addToast('Demo reconciliation and settlement data restored.', 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Reconciliation Dashboard"
        description="Simulated transaction-to-settlement matching, discrepancy tracking, and accuracy telemetry (no real banking connections)."
      />

      <ReconciliationSubNav />

      {/* Execution & Filters Bar */}
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Date From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs text-navy-900"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Date To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs text-navy-900"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Merchant</span>
              <select
                value={merchantFilter}
                onChange={(e) => setMerchantFilter(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs text-navy-900"
              >
                <option value="ALL">All Merchants</option>
                {merchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Gateway</span>
              <select
                value={gatewayFilter}
                onChange={(e) => setGatewayFilter(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs text-navy-900"
              >
                <option value="ALL">All Gateways</option>
                {gateways.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => executeRecon(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100 disabled:opacity-50"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => executeRecon(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              Run Reconciliation
            </button>
            <button
              type="button"
              onClick={() => {
                triggerFileDownload(
                  recordsToCsv(filtered),
                  'payroute-reconciliation-export.csv',
                  'text/csv;charset=utf-8'
                )
                addToast('Exported filtered reconciliation CSV.', 'success')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-semibold text-navy-600 hover:bg-surface-100"
              title="Reset simulated demo data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>
        </div>

        {(isRunning || lastRun) && (
          <div className="mt-4 space-y-2 rounded-lg border border-surface-200 bg-surface-100/70 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-navy-800">
                <RefreshCw
                  className={`h-3.5 w-3.5 text-primary-600 ${isRunning ? 'animate-spin' : ''}`}
                />
                {isRunning
                  ? 'Running deterministic matching engine...'
                  : lastRun?.previewOnly
                    ? `Preview Run ${lastRun.runId} (Not persisted)`
                    : `Last Run ${lastRun?.runId}`}
              </span>
              {lastRun && !isRunning && (
                <span className="text-navy-600">
                  {lastRun.totalProcessed} processed · {lastRun.matchedCount} matched ·{' '}
                  {lastRun.partiallyMatchedCount} partial · {lastRun.mismatchCount} mismatch ·{' '}
                  {lastRun.duplicateCount} duplicate · {lastRun.unmatchedCount} unmatched ·{' '}
                  <strong>{lastRun.accuracyPercent}% accuracy</strong>
                </span>
              )}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-200">
              <div
                className="h-full bg-primary-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCardComponent key={metric.id} metric={metric} />
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            Daily Transaction vs Settlement
          </h2>
          <p className="mb-4 text-xs text-navy-500">
            Simulated major-unit comparison by transaction date
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="transaction" name="Transactions" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="settlement" name="Settlements" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            Matched vs Exception Trends
          </h2>
          <p className="mb-4 text-xs text-navy-500">
            Daily count of clean matches vs exceptions
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="success" name="Matched/Partial" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="failed" name="Exceptions" stroke="#ef4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            Reconciliation Status Distribution
          </h2>
          <p className="mb-4 text-xs text-navy-500">Breakdown of filtered records</p>
          <div className="flex h-64 flex-col items-center justify-center gap-4 sm:flex-row">
            <div className="h-52 w-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {statusDistribution.map((item) => (
                      <Cell key={item.status} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 text-xs">
              {statusDistribution.map((item) => (
                <div key={item.status} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                  <span className="w-32 text-navy-700">{item.status}</span>
                  <span className="font-semibold text-navy-900">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            Gateway-Wise Settlement Comparison
          </h2>
          <p className="mb-4 text-xs text-navy-500">
            Transaction vs settled totals by gateway
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gatewayComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="gateway" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="tx" name="Transaction" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="settled" name="Settled" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="mb-1 text-sm font-semibold text-navy-900">
          Monthly Financial Summary (Simulated)
        </h2>
        <p className="mb-4 text-xs text-navy-500">
          Trailing quarter transaction vs settled volume trend
        </p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlySummary}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#627d98' }} />
              <YAxis tick={{ fontSize: 12, fill: '#627d98' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="tx" name="Transaction Volume" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              <Bar dataKey="settled" name="Settled Volume" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
