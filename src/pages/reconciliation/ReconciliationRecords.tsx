import { useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  Columns3,
  Download,
  Eye,
  Play,
  Search,
  X,
} from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import TablePagination from '../../components/ui/TablePagination'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import ReconciliationSubNav from '../../components/reconciliation/ReconciliationSubNav'
import { ReconStatusBadge } from '../../components/financial/FinancialBadges'
import type {
  ReconciliationRecord,
  ReconciliationStatus,
} from '../../types/reconciliation'
import {
  addReconciliationNote,
  getReconciliationRecords,
  recordsToCsv,
  resolveReconciliationRecord,
  runReconciliation,
} from '../../services/reconciliationService'
import { formatCurrencyFromMinor } from '../../utils/currency'
import { paginateRecords } from '../../utils/tableHelpers'
import { triggerFileDownload } from '../../utils/downloadHelpers'

const STATUS_OPTIONS: (ReconciliationStatus | 'ALL')[] = [
  'ALL',
  'Matched',
  'Partially Matched',
  'Unmatched',
  'Mismatch',
  'Duplicate',
  'Under Review',
  'Resolved',
]

export default function ReconciliationRecords() {
  const [records, setRecords] = useState<ReconciliationRecord[]>(() =>
    getReconciliationRecords()
  )
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ReconciliationStatus | 'ALL'>('ALL')
  const [gatewayFilter, setGatewayFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<'transactionDate' | 'differenceMinor' | 'transactionAmountMinor'>('transactionDate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [showGatewayCol, setShowGatewayCol] = useState(true)
  const [showDatesCol, setShowDatesCol] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [noteText, setNoteText] = useState('')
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
    () => Array.from(new Set(records.map((r) => r.gateway))).sort(),
    [records]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = records.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false
      if (gatewayFilter !== 'ALL' && r.gateway !== gatewayFilter) return false
      if (!q) return true
      return (
        r.id.toLowerCase().includes(q) ||
        r.transactionId.toLowerCase().includes(q) ||
        r.merchantName.toLowerCase().includes(q) ||
        r.gateway.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortBy === 'transactionDate') {
        return a.transactionDate.localeCompare(b.transactionDate) * mul
      }
      return (a[sortBy] - b[sortBy]) * mul
    })
  }, [records, search, statusFilter, gatewayFilter, sortBy, sortDir])

  const paginated = paginateRecords(filtered, page, pageSize)
  const activeRecord = useMemo(
    () => records.find((r) => r.id === activeId) ?? null,
    [records, activeId]
  )

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(col)
      setSortDir('desc')
    }
  }

  const handleReconcileSelected = () => {
    if (selectedIds.length === 0) return
    const res = runReconciliation({ selectedRecordIds: selectedIds })
    setRecords(getReconciliationRecords())
    setSelectedIds([])
    addToast(`Reconciled selected records (${res.summary.accuracyPercent}% accuracy).`, 'success')
  }

  const handleResolve = (id: string) => {
    const updated = resolveReconciliationRecord(id, noteText || 'Resolved in records drawer.')
    if (!updated) return
    setRecords(getReconciliationRecords())
    setNoteText('')
    addToast(`${id} marked as Resolved.`, 'success')
  }

  const handleAddNote = (id: string) => {
    if (!noteText.trim()) return
    const updated = addReconciliationNote(id, noteText)
    if (!updated) return
    setRecords(getReconciliationRecords())
    setNoteText('')
    addToast(`Note added to ${id}.`, 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reconciliation Records"
        description="Search, inspect, compare transaction vs settlement values, add notes, and resolve discrepancies."
      />

      <ReconciliationSubNav />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search reconciliation ID, transaction, merchant..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs text-navy-900"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as ReconciliationStatus | 'ALL')
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-medium text-navy-800"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'All Statuses' : s}
              </option>
            ))}
          </select>
          <select
            value={gatewayFilter}
            onChange={(e) => {
              setGatewayFilter(e.target.value)
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-medium text-navy-800"
          >
            <option value="ALL">All Gateways</option>
            {gateways.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowGatewayCol((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs text-navy-700 hover:bg-surface-100"
            title="Toggle Gateway column"
          >
            <Columns3 className="h-3.5 w-3.5" />
            GW
          </button>
          <button
            type="button"
            onClick={() => setShowDatesCol((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs text-navy-700 hover:bg-surface-100"
            title="Toggle Date columns"
          >
            <Columns3 className="h-3.5 w-3.5" />
            Dates
          </button>
          <button
            type="button"
            onClick={() => {
              triggerFileDownload(
                recordsToCsv(filtered),
                'reconciliation-records.csv',
                'text/csv;charset=utf-8'
              )
              addToast('Exported CSV.', 'success')
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => {
              triggerFileDownload(
                JSON.stringify(filtered, null, 2),
                'reconciliation-records.json',
                'application/json'
              )
              addToast('Exported JSON.', 'success')
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleReconcileSelected}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <Play className="h-3.5 w-3.5" />
              Reconcile Selected ({selectedIds.length})
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="w-8 pb-2.5 pr-2">
                  <span className="sr-only">Select</span>
                </th>
                <th className="pb-2.5 pr-3 font-semibold">Recon ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Transaction ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Merchant</th>
                {showGatewayCol && <th className="pb-2.5 pr-3 font-semibold">Gateway</th>}
                <th className="pb-2.5 pr-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSort('transactionAmountMinor')}
                    className="hover:text-navy-900"
                  >
                    Tx Amount
                  </button>
                </th>
                <th className="pb-2.5 pr-3 font-semibold">Settled</th>
                <th className="pb-2.5 pr-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSort('differenceMinor')}
                    className="hover:text-navy-900"
                  >
                    Difference
                  </button>
                </th>
                {showDatesCol && (
                  <>
                    <th className="pb-2.5 pr-3 font-semibold">
                      <button
                        type="button"
                        onClick={() => handleSort('transactionDate')}
                        className="hover:text-navy-900"
                      >
                        Tx Date
                      </button>
                    </th>
                    <th className="pb-2.5 pr-3 font-semibold">Settle Date</th>
                  </>
                )}
                <th className="pb-2.5 pr-3 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {paginated.items.map((rec) => (
                <tr key={rec.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(rec.id)}
                      onChange={() => toggleSelect(rec.id)}
                      aria-label={`Select ${rec.id}`}
                    />
                  </td>
                  <td className="py-3 pr-3 font-mono font-medium text-navy-900">
                    {rec.id}
                  </td>
                  <td className="py-3 pr-3 font-mono text-navy-700">
                    {rec.transactionId}
                  </td>
                  <td className="py-3 pr-3 text-navy-700">{rec.merchantName}</td>
                  {showGatewayCol && (
                    <td className="py-3 pr-3 text-navy-600">{rec.gateway}</td>
                  )}
                  <td className="py-3 pr-3 font-medium text-navy-900">
                    {formatCurrencyFromMinor(rec.transactionAmountMinor, rec.currency)}
                  </td>
                  <td className="py-3 pr-3 font-medium text-navy-900">
                    {formatCurrencyFromMinor(
                      rec.settlementAmountMinor,
                      rec.settlementCurrency ?? rec.currency
                    )}
                  </td>
                  <td
                    className={`py-3 pr-3 font-semibold ${
                      rec.differenceMinor === 0
                        ? 'text-success-700'
                        : 'text-danger-600'
                    }`}
                  >
                    {formatCurrencyFromMinor(rec.differenceMinor, rec.currency)}
                  </td>
                  {showDatesCol && (
                    <>
                      <td className="py-3 pr-3 text-navy-600">
                        {rec.transactionDate}
                      </td>
                      <td className="py-3 pr-3 text-navy-600">
                        {rec.settlementDate ?? '—'}
                      </td>
                    </>
                  )}
                  <td className="py-3 pr-3">
                    <ReconStatusBadge status={rec.status} />
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => setActiveId(rec.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-surface-300 bg-surface-50 px-2 py-1 text-[11px] font-semibold text-navy-700 hover:bg-surface-100"
                    >
                      <Eye className="h-3 w-3" />
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {paginated.items.length === 0 && (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-navy-500">
                    No reconciliation records match the active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4">
          <TablePagination
            currentPage={paginated.safePage}
            totalPages={paginated.totalPages}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </div>
      </Card>

      {/* Comparison Drawer */}
      {activeRecord && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-900/25 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-surface-300 bg-surface-50 p-6 shadow-modal">
            <div className="flex items-start justify-between border-b border-surface-200 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-primary-600">
                  {activeRecord.id}
                </p>
                <h2 className="text-base font-bold text-navy-900">
                  Transaction vs Settlement Comparison
                </h2>
                <p className="text-xs text-navy-500">
                  {activeRecord.merchantName} · {activeRecord.gateway}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="rounded-lg p-1.5 text-navy-400 hover:bg-surface-200 hover:text-navy-700"
                aria-label="Close drawer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5 text-xs">
              <div className="flex items-center justify-between">
                <ReconStatusBadge status={activeRecord.status} />
                <span className="font-medium text-navy-500">
                  Confidence: <strong className="text-navy-900">{activeRecord.matchConfidence}%</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-surface-200 bg-surface-100/70 p-4">
                <div>
                  <p className="font-semibold text-navy-500">Internal Transaction</p>
                  <p className="mt-1 font-mono font-semibold text-navy-900">
                    {activeRecord.transactionId}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy-900">
                    {formatCurrencyFromMinor(
                      activeRecord.transactionAmountMinor,
                      activeRecord.currency
                    )}
                  </p>
                  <p className="text-navy-500">{activeRecord.transactionDate}</p>
                </div>
                <div>
                  <p className="font-semibold text-navy-500">Settlement Record</p>
                  <p className="mt-1 font-mono font-semibold text-navy-900">
                    {activeRecord.settlementRef ?? 'Missing'}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy-900">
                    {formatCurrencyFromMinor(
                      activeRecord.settlementAmountMinor,
                      activeRecord.settlementCurrency ?? activeRecord.currency
                    )}
                  </p>
                  <p className="text-navy-500">
                    {activeRecord.settlementDate ?? 'Pending'}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-2 font-semibold text-navy-800">
                  Internal Notes ({activeRecord.notes.length})
                </h3>
                <ul className="space-y-1.5">
                  {activeRecord.notes.map((n, i) => (
                    <li
                      key={`${activeRecord.id}-n-${i}`}
                      className="rounded-lg border border-surface-200 bg-surface-50 p-2.5 text-navy-700"
                    >
                      {n}
                    </li>
                  ))}
                </ul>
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-navy-700">
                  Add Note / Resolution Comment
                </span>
                <textarea
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Enter operator investigation note..."
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 p-2.5 text-xs text-navy-900"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAddNote(activeRecord.id)}
                  className="rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 font-semibold text-navy-700 hover:bg-surface-100"
                >
                  Save Note
                </button>
                {activeRecord.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => handleResolve(activeRecord.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-success-600 px-3.5 py-2 font-semibold text-white hover:bg-success-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Resolve Discrepancy
                  </button>
                )}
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
