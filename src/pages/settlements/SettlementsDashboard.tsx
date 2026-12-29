import { useMemo, useRef, useState } from 'react'
import { Eye, Search, X } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import MetricCardComponent from '../../components/ui/MetricCardComponent'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import SettlementSubNav from '../../components/settlements/SettlementSubNav'
import { SettlementStatusBadge } from '../../components/financial/FinancialBadges'
import type { MetricCard } from '../../types'
import type { SettlementRecord, SettlementStatus } from '../../types/settlement'
import {
  getSettlementDashboardSummary,
  getSettlements,
  updateSettlementStatus,
} from '../../services/settlementService'
import { formatCurrencyFromMinor } from '../../utils/currency'

const LIFECYCLE_STEPS = [
  'Transaction Captured',
  'Payment Confirmed',
  'Settlement Calculated',
  'Settlement Scheduled',
  'Settlement Processing',
  'Settlement Completed',
] as const

export default function SettlementsDashboard() {
  const [list, setList] = useState<SettlementRecord[]>(() => getSettlements())
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<SettlementStatus | 'ALL'>('ALL')
  const [gatewayFilter, setGatewayFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('')
  const [minAmountMajor, setMinAmountMajor] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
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

  const gateways = useMemo(
    () => Array.from(new Set(list.map((s) => s.gateway))).sort(),
    [list]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const minMinor = minAmountMajor ? Number(minAmountMajor) * 100 : 0
    return list.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false
      if (gatewayFilter !== 'ALL' && s.gateway !== gatewayFilter) return false
      if (dateFilter && s.scheduledDate !== dateFilter) return false
      if (minMinor > 0 && s.netSettlementMinor < minMinor) return false
      if (!q) return true
      return (
        s.id.toLowerCase().includes(q) ||
        s.transactionId.toLowerCase().includes(q) ||
        s.merchantName.toLowerCase().includes(q)
      )
    })
  }, [list, search, statusFilter, gatewayFilter, dateFilter, minAmountMajor])

  const summary = useMemo(() => getSettlementDashboardSummary(filtered), [filtered])
  const active = useMemo(() => list.find((s) => s.id === activeId) ?? null, [list, activeId])

  const metrics: MetricCard[] = [
    {
      id: 'st-vol',
      title: 'Total Net Settlement',
      value: formatCurrencyFromMinor(summary.totalVolumeMinor, 'INR'),
      change: `${filtered.length} records`,
      changeType: 'positive',
      comparisonLabel: 'Simulated calculations only',
      icon: 'IndianRupee',
    },
    {
      id: 'st-comp',
      title: 'Completed Settlements',
      value: String(summary.completedCount),
      change: `${summary.pendingCount} pending`,
      changeType: 'positive',
      comparisonLabel: 'Ready / scheduled included',
      icon: 'CheckCircle2',
    },
    {
      id: 'st-fail',
      title: 'Failed / Delayed',
      value: String(summary.failedCount + summary.delayedCount),
      change: `${summary.failedCount} failed · ${summary.delayedCount} delayed/hold`,
      changeType: summary.failedCount > 0 ? 'negative' : 'neutral',
      comparisonLabel: 'Requires monitoring',
      icon: 'XCircle',
    },
    {
      id: 'st-avg',
      title: 'Avg Settlement Time',
      value: `${summary.avgDelayHours} h`,
      change: 'Simulated SLA',
      changeType: 'neutral',
      comparisonLabel: 'Capture to settlement',
      icon: 'Clock',
    },
  ]

  const handleStatusChange = (id: string, nextStatus: SettlementStatus) => {
    const updated = updateSettlementStatus(id, nextStatus)
    if (!updated) return
    setList(getSettlements())
    addToast(`${id} updated to ${nextStatus}.`, 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settlement Management"
        description="Track simulated settlement lifecycles, fee calculation breakdowns, and gateway settlement schedules."
      />

      <SettlementSubNav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCardComponent key={metric.id} metric={metric} />
        ))}
      </div>

      {/* Lifecycle Reference Bar */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-semibold text-navy-500">Lifecycle:</span>
          {LIFECYCLE_STEPS.map((step, i) => (
            <span key={step} className="inline-flex items-center gap-2">
              <span className="rounded-md border border-primary-200 bg-primary-50 px-2 py-0.5 font-medium text-primary-700">
                {i + 1}. {step}
              </span>
              {i < LIFECYCLE_STEPS.length - 1 && <span className="text-navy-300">→</span>}
            </span>
          ))}
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search settlement ID, transaction, merchant..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as SettlementStatus | 'ALL')}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
          >
            {(['ALL', 'Pending', 'Scheduled', 'Processing', 'Completed', 'On Hold', 'Delayed', 'Failed', 'Cancelled', 'Reversed'] as const).map((s) => (
              <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s}</option>
            ))}
          </select>
          <select
            value={gatewayFilter}
            onChange={(e) => setGatewayFilter(e.target.value)}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
          >
            <option value="ALL">All Gateways</option>
            {gateways.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs"
            aria-label="Filter by scheduled date"
          />
          <input
            type="number"
            min={0}
            value={minAmountMajor}
            onChange={(e) => setMinAmountMajor(e.target.value)}
            placeholder="Min Net"
            className="w-24 rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-3 font-semibold">Settlement ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Merchant</th>
                <th className="pb-2.5 pr-3 font-semibold">Gateway</th>
                <th className="pb-2.5 pr-3 font-semibold">Gross</th>
                <th className="pb-2.5 pr-3 font-semibold">Fees</th>
                <th className="pb-2.5 pr-3 font-semibold">Net Settlement</th>
                <th className="pb-2.5 pr-3 font-semibold">Scheduled</th>
                <th className="pb-2.5 pr-3 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-3 font-mono font-semibold text-navy-900">{s.id}</td>
                  <td className="py-3 pr-3 text-navy-700">{s.merchantName}</td>
                  <td className="py-3 pr-3 text-navy-600">{s.gateway}</td>
                  <td className="py-3 pr-3 text-navy-900">
                    {formatCurrencyFromMinor(s.grossAmountMinor, s.currency)}
                  </td>
                  <td className="py-3 pr-3 text-danger-600">
                    -{formatCurrencyFromMinor(s.gatewayFeeMinor + s.platformFeeMinor, s.currency)}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-success-700">
                    {formatCurrencyFromMinor(s.netSettlementMinor, s.currency)}
                  </td>
                  <td className="py-3 pr-3 text-navy-600">{s.scheduledDate}</td>
                  <td className="py-3 pr-3">
                    <SettlementStatusBadge status={s.status} />
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => setActiveId(s.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-surface-300 bg-surface-50 px-2 py-1 text-[11px] font-semibold text-navy-700 hover:bg-surface-100"
                    >
                      <Eye className="h-3 w-3" />
                      Breakdown
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {active && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-900/25 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-surface-300 bg-surface-50 p-6 shadow-modal">
            <div className="flex items-start justify-between border-b border-surface-200 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-primary-600">{active.id}</p>
                <h2 className="text-base font-bold text-navy-900">
                  Simulated Settlement Breakdown
                </h2>
                <p className="text-xs text-navy-500">
                  {active.merchantName} · {active.gateway} · {active.transactionId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="rounded-lg p-1.5 text-navy-400 hover:bg-surface-200"
                aria-label="Close breakdown drawer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5 text-xs">
              <div className="flex items-center justify-between">
                <SettlementStatusBadge status={active.status} />
                <span className="text-navy-500">{active.lifecycleStage}</span>
              </div>

              <div className="space-y-2 rounded-xl border border-surface-200 bg-surface-100/70 p-4">
                <div className="flex justify-between">
                  <span className="text-navy-600">Gross Transaction Amount</span>
                  <span className="font-semibold text-navy-900">
                    {formatCurrencyFromMinor(active.breakdown.grossAmountMinor, active.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-600">Refund Deduction</span>
                  <span className="text-danger-600">
                    -{formatCurrencyFromMinor(active.breakdown.refundAmountMinor, active.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-600">Gateway Processing Fee</span>
                  <span className="text-danger-600">
                    -{formatCurrencyFromMinor(active.breakdown.gatewayFeeMinor, active.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-600">Platform Fee</span>
                  <span className="text-danger-600">
                    -{formatCurrencyFromMinor(active.breakdown.platformFeeMinor, active.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-600">Other Deductions</span>
                  <span className="text-danger-600">
                    -{formatCurrencyFromMinor(active.breakdown.otherDeductionMinor, active.currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-surface-300 pt-2 text-sm font-bold">
                  <span className="text-navy-900">Net Settlement (Simulated)</span>
                  <span className="text-success-700">
                    {formatCurrencyFromMinor(active.breakdown.netSettlementMinor, active.currency)}
                  </span>
                </div>
              </div>

              <p className="rounded-lg border border-primary-100 bg-primary-50/60 p-3 text-[11px] text-primary-800">
                {active.breakdown.explanation}
              </p>

              <div className="flex flex-wrap gap-2">
                {active.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(active.id, 'Completed')}
                    className="rounded-lg bg-success-600 px-3 py-1.5 font-semibold text-white hover:bg-success-700"
                  >
                    Mark Completed
                  </button>
                )}
                {active.status !== 'On Hold' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(active.id, 'On Hold')}
                    className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 font-semibold text-orange-700 hover:bg-orange-100"
                  >
                    Put On Hold
                  </button>
                )}
                {active.status !== 'Delayed' && active.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(active.id, 'Delayed')}
                    className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-1.5 font-semibold text-warning-700 hover:bg-warning-100"
                  >
                    Mark Delayed
                  </button>
                )}
              </div>

              <div>
                <h3 className="mb-2 font-semibold text-navy-800">Timeline</h3>
                <ul className="space-y-2">
                  {active.timeline.map((ev, i) => (
                    <li key={i} className="rounded-lg border border-surface-200 bg-surface-50 p-2.5">
                      <p className="font-semibold text-navy-900">{ev.stage}</p>
                      <p className="text-[11px] text-navy-600">{ev.detail}</p>
                      <p className="text-[10px] text-navy-400">
                        {ev.timestamp.slice(0, 19).replace('T', ' ')}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
