import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, Search, ShieldAlert, XCircle } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../components/ui/Toast'
import RiskSubNav from '../components/risk/RiskSubNav'
import {
  AlertStatusBadge,
  RiskDecisionBadge,
  RiskLevelBadge,
} from '../components/risk/RiskBadges'
import type { FraudAlert, FraudAlertStatus } from '../types/riskFraud'
import {
  getFraudAlerts,
  updateFraudAlertStatus,
} from '../services/riskEngineService'
import { formatCurrencyFromMinor } from '../utils/currency'

const STATUS_OPTIONS: (FraudAlertStatus | 'ALL')[] = [
  'ALL',
  'OPEN',
  'INVESTIGATING',
  'APPROVED',
  'CONFIRMED_FRAUD',
  'DISMISSED',
]

export default function FraudAlerts() {
  const [alerts, setAlerts] = useState<FraudAlert[]>(() => getFraudAlerts())
  const [statusFilter, setStatusFilter] = useState<FraudAlertStatus | 'ALL'>('ALL')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [noteInput, setNoteInput] = useState('')
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return alerts.filter((alert) => {
      if (statusFilter !== 'ALL' && alert.status !== statusFilter) return false
      if (!q) return true
      return (
        alert.referenceId.toLowerCase().includes(q) ||
        alert.merchantName.toLowerCase().includes(q) ||
        alert.triggeredRuleNames.some((r) => r.toLowerCase().includes(q))
      )
    })
  }, [alerts, search, statusFilter])

  const selectedAlert = useMemo(
    () => alerts.find((a) => a.id === selectedId) ?? null,
    [alerts, selectedId]
  )

  const handleTransition = (alertId: string, nextStatus: FraudAlertStatus) => {
    const updated = updateFraudAlertStatus(
      alertId,
      nextStatus,
      noteInput || undefined
    )
    if (!updated) return
    setAlerts(getFraudAlerts())
    setNoteInput('')
    addToast(
      `Alert ${updated.referenceId} marked as ${nextStatus.replace(/_/g, ' ')}.`,
      nextStatus === 'CONFIRMED_FRAUD' ? 'warning' : 'success'
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fraud Alerts Queue"
        description="Investigate high-risk and blocked transactions, add analyst notes, and resolve fraud cases."
      />

      <RiskSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference, merchant, or rule..."
                className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as FraudAlertStatus | 'ALL')
              }
              aria-label="Filter alerts by status"
              className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-medium text-navy-800 focus:border-primary-500 focus:outline-none"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status === 'ALL' ? 'All Statuses' : status.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-surface-300 p-10 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-navy-300" />
              <p className="mt-2 text-sm font-medium text-navy-700">
                No matching fraud alerts
              </p>
              <p className="mt-1 text-xs text-navy-500">
                Adjust filters or simulate a high-risk transaction in the Risk Simulator.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-surface-200 text-navy-500">
                    <th className="pb-2.5 pr-4 font-semibold">Reference</th>
                    <th className="pb-2.5 pr-4 font-semibold">Merchant</th>
                    <th className="pb-2.5 pr-4 font-semibold">Amount</th>
                    <th className="pb-2.5 pr-4 font-semibold">Score</th>
                    <th className="pb-2.5 pr-4 font-semibold">Decision</th>
                    <th className="pb-2.5 pr-4 font-semibold">Status</th>
                    <th className="pb-2.5 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-200">
                  {filtered.map((alert) => (
                    <tr
                      key={alert.id}
                      className={
                        selectedId === alert.id
                          ? 'bg-primary-50/50'
                          : 'hover:bg-surface-100/70'
                      }
                    >
                      <td className="py-3 pr-4 font-mono font-medium text-navy-900">
                        {alert.referenceId}
                      </td>
                      <td className="py-3 pr-4 text-navy-700">
                        {alert.merchantName}
                      </td>
                      <td className="py-3 pr-4 font-medium text-navy-900">
                        {formatCurrencyFromMinor(alert.amountMinor, alert.currency)}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="font-semibold text-navy-900">
                          {alert.riskScore}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <RiskDecisionBadge decision={alert.decision} />
                      </td>
                      <td className="py-3 pr-4">
                        <AlertStatusBadge status={alert.status} />
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(alert.id)
                            setNoteInput(alert.resolutionNote ?? '')
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-surface-300 bg-surface-50 px-2.5 py-1 text-[11px] font-semibold text-navy-700 hover:bg-surface-100"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Analyst Review Panel */}
        <Card>
          {!selectedAlert ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
              <ShieldAlert className="h-8 w-8 text-navy-300" />
              <p className="mt-2 text-sm font-semibold text-navy-800">
                Select an Alert to Review
              </p>
              <p className="mt-1 text-xs text-navy-500">
                Inspect triggered rules and record an analyst decision.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-surface-200 pb-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-primary-600">
                    {selectedAlert.referenceId}
                  </p>
                  <h3 className="text-sm font-bold text-navy-900">
                    {selectedAlert.merchantName}
                  </h3>
                  <p className="text-xs text-navy-500">
                    {formatCurrencyFromMinor(
                      selectedAlert.amountMinor,
                      selectedAlert.currency
                    )}
                  </p>
                </div>
                <AlertStatusBadge status={selectedAlert.status} />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-navy-500">Score:</span>
                <span className="text-sm font-bold text-navy-900">
                  {selectedAlert.riskScore}/100
                </span>
                <RiskLevelBadge level={selectedAlert.riskLevel} />
                <RiskDecisionBadge decision={selectedAlert.decision} />
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-navy-700">
                  Triggered Rules / Signals
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedAlert.triggeredRuleNames.map((name) => (
                    <span
                      key={name}
                      className="rounded-md border border-surface-300 bg-surface-100 px-2 py-1 text-[11px] font-medium text-navy-700"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-navy-700">
                  Analyst Resolution Note
                </span>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Document investigation findings..."
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 p-2.5 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTransition(selectedAlert.id, 'INVESTIGATING')}
                  className="rounded-lg border border-warning-100 bg-warning-50 px-3 py-2 text-xs font-semibold text-warning-700 hover:bg-warning-100"
                >
                  Investigate
                </button>
                <button
                  type="button"
                  onClick={() => handleTransition(selectedAlert.id, 'APPROVED')}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-success-100 bg-success-50 px-3 py-2 text-xs font-semibold text-success-700 hover:bg-success-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleTransition(selectedAlert.id, 'CONFIRMED_FRAUD')}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-danger-100 bg-danger-50 px-3 py-2 text-xs font-semibold text-danger-700 hover:bg-danger-100"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Confirm Fraud
                </button>
                <button
                  type="button"
                  onClick={() => handleTransition(selectedAlert.id, 'DISMISSED')}
                  className="rounded-lg border border-surface-300 bg-surface-100 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-200"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
