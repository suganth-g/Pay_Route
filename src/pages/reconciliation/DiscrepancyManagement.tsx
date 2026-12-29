import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, Paperclip, Search } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import ReconciliationSubNav from '../../components/reconciliation/ReconciliationSubNav'
import {
  DiscrepancyStatusBadge,
  SeverityBadge,
} from '../../components/financial/FinancialBadges'
import type {
  DiscrepancyRecord,
  DiscrepancySeverity,
  DiscrepancyStatus,
} from '../../types/discrepancy'
import {
  getDiscrepancies,
  updateDiscrepancy,
} from '../../services/discrepancyService'
import { SIMULATED_OPERATORS } from '../../services/reconciliationAuditService'
import { formatCurrencyFromMinor } from '../../utils/currency'

export default function DiscrepancyManagement() {
  const [list, setList] = useState<DiscrepancyRecord[]>(() => getDiscrepancies())
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<DiscrepancyStatus | 'ALL'>('ALL')
  const [severityFilter, setSeverityFilter] = useState<DiscrepancySeverity | 'ALL'>('ALL')
  const [selectedId, setSelectedId] = useState<string | null>(list[0]?.id ?? null)
  const [noteInput, setNoteInput] = useState('')
  const [evidenceInput, setEvidenceInput] = useState('')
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

  const filtered = useMemo(
    () =>
      getDiscrepancies({
        status: statusFilter,
        severity: severityFilter,
        search,
      }),
    [list, statusFilter, severityFilter, search] // eslint-disable-line react-hooks/exhaustive-deps
  )

  const selected = useMemo(
    () => list.find((d) => d.id === selectedId) ?? null,
    [list, selectedId]
  )

  const applyUpdate = (
    id: string,
    payload: Parameters<typeof updateDiscrepancy>[1],
    toastMsg: string
  ) => {
    const updated = updateDiscrepancy(id, payload)
    if (!updated) return
    setList(getDiscrepancies())
    addToast(toastMsg, payload.status === 'Escalated' ? 'warning' : 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discrepancy Management Center"
        description="Assign, investigate, attach simulated evidence, escalate, and resolve reconciliation discrepancies."
      />

      <ReconciliationSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, transaction, merchant, category..."
                className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs text-navy-900"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DiscrepancyStatus | 'ALL')}
              className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
            >
              {(['ALL', 'Open', 'Assigned', 'Investigating', 'Escalated', 'Resolved', 'Closed'] as const).map((s) => (
                <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s}</option>
              ))}
            </select>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as DiscrepancySeverity | 'ALL')}
              className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
            >
              {(['ALL', 'Low', 'Medium', 'High', 'Critical'] as const).map((s) => (
                <option key={s} value={s}>{s === 'ALL' ? 'All Severities' : s}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-surface-200 text-navy-500">
                  <th className="pb-2.5 pr-3 font-semibold">ID</th>
                  <th className="pb-2.5 pr-3 font-semibold">Category</th>
                  <th className="pb-2.5 pr-3 font-semibold">Merchant</th>
                  <th className="pb-2.5 pr-3 font-semibold">Difference</th>
                  <th className="pb-2.5 pr-3 font-semibold">Severity</th>
                  <th className="pb-2.5 pr-3 font-semibold">Status</th>
                  <th className="pb-2.5 font-semibold">Operator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-200">
                {filtered.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedId(d.id)}
                    className={`cursor-pointer transition-colors ${
                      selectedId === d.id
                        ? 'bg-primary-50/60'
                        : 'hover:bg-surface-100/70'
                    }`}
                  >
                    <td className="py-3 pr-3 font-mono font-semibold text-navy-900">
                      {d.id}
                    </td>
                    <td className="py-3 pr-3 text-navy-800">{d.category}</td>
                    <td className="py-3 pr-3 text-navy-600">{d.merchantName}</td>
                    <td className="py-3 pr-3 font-semibold text-danger-600">
                      {formatCurrencyFromMinor(d.differenceMinor, d.currency)}
                    </td>
                    <td className="py-3 pr-3">
                      <SeverityBadge severity={d.severity} />
                    </td>
                    <td className="py-3 pr-3">
                      <DiscrepancyStatusBadge status={d.status} />
                    </td>
                    <td className="py-3 text-navy-600">
                      {d.assignedTo ?? 'Unassigned'}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-navy-500">
                      No discrepancies match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          {!selected ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <AlertTriangle className="h-8 w-8 text-navy-300" />
              <p className="mt-2 text-sm font-semibold text-navy-800">
                Select a discrepancy
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-start justify-between gap-2 border-b border-surface-200 pb-3">
                <div>
                  <p className="font-mono font-semibold text-primary-600">{selected.id}</p>
                  <h3 className="text-sm font-bold text-navy-900">{selected.category}</h3>
                  <p className="text-navy-500">
                    {selected.transactionId} · {selected.merchantName}
                  </p>
                </div>
                <DiscrepancyStatusBadge status={selected.status} />
              </div>

              <div className="flex items-center gap-2">
                <SeverityBadge severity={selected.severity} />
                <span className="font-semibold text-danger-600">
                  Diff: {formatCurrencyFromMinor(selected.differenceMinor, selected.currency)}
                </span>
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-navy-700">Assign Operator</span>
                <select
                  value={selected.assignedTo ?? ''}
                  onChange={(e) =>
                    applyUpdate(
                      selected.id,
                      {
                        assignedTo: e.target.value || null,
                        status: selected.status === 'Open' ? 'Assigned' : selected.status,
                      },
                      `Assigned ${selected.id}.`
                    )
                  }
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs text-navy-900"
                >
                  <option value="">Unassigned</option>
                  {SIMULATED_OPERATORS.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    applyUpdate(selected.id, { status: 'Investigating' }, `${selected.id} moved to Investigating.`)
                  }
                  className="rounded-lg border border-warning-100 bg-warning-50 px-2.5 py-2 font-semibold text-warning-700 hover:bg-warning-100"
                >
                  Investigate
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyUpdate(selected.id, { status: 'Escalated' }, `${selected.id} escalated.`)
                  }
                  className="rounded-lg border border-purple-100 bg-purple-50 px-2.5 py-2 font-semibold text-purple-700 hover:bg-purple-100"
                >
                  Escalate
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyUpdate(selected.id, { status: 'Resolved' }, `${selected.id} resolved.`)
                  }
                  className="rounded-lg border border-success-100 bg-success-50 px-2.5 py-2 font-semibold text-success-700 hover:bg-success-100"
                >
                  Resolve
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyUpdate(selected.id, { status: 'Closed' }, `${selected.id} closed.`)
                  }
                  className="rounded-lg border border-surface-300 bg-surface-100 px-2.5 py-2 font-semibold text-navy-700 hover:bg-surface-200"
                >
                  Close
                </button>
              </div>

              {/* Evidence */}
              <div className="space-y-1.5">
                <p className="font-semibold text-navy-700">
                  Simulated Evidence References ({selected.evidenceRefs.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.evidenceRefs.map((ref) => (
                    <span
                      key={ref}
                      className="inline-flex items-center gap-1 rounded-md border border-surface-300 bg-surface-100 px-2 py-1 text-[11px] text-navy-700"
                    >
                      <Paperclip className="h-3 w-3" />
                      {ref}
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={evidenceInput}
                    onChange={(e) => setEvidenceInput(e.target.value)}
                    placeholder="e.g. EV-BANK-FEED.csv"
                    className="flex-1 rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!evidenceInput.trim()) return
                      applyUpdate(selected.id, { evidenceRef: evidenceInput }, 'Evidence reference attached.')
                      setEvidenceInput('')
                    }}
                    className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 font-semibold text-navy-700 hover:bg-surface-100"
                  >
                    Attach
                  </button>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <p className="font-semibold text-navy-700">Investigation Notes</p>
                <textarea
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add finding..."
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!noteInput.trim()) return
                    applyUpdate(selected.id, { note: noteInput }, 'Note added.')
                    setNoteInput('')
                  }}
                  className="rounded-lg bg-primary-600 px-3 py-1.5 font-semibold text-white hover:bg-primary-700"
                >
                  Add Note
                </button>
              </div>

              {/* Audit History */}
              <div>
                <p className="mb-1.5 font-semibold text-navy-700">Audit History</p>
                <ul className="max-h-40 space-y-1.5 overflow-y-auto">
                  {selected.auditHistory.map((h) => (
                    <li key={h.id} className="rounded-lg border border-surface-200 bg-surface-100/60 p-2">
                      <p className="font-semibold text-navy-800">{h.action}</p>
                      <p className="text-[11px] text-navy-600">{h.detail}</p>
                      <p className="text-[10px] text-navy-400">
                        {h.actor} · {h.timestamp.slice(0, 16).replace('T', ' ')}
                      </p>
                    </li>
                  ))}
                </ul>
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
