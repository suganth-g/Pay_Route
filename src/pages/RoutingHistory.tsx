import { useMemo, useState } from 'react'
import { Eye, Inbox, Search, Trash2, X } from 'lucide-react'
import type { RoutingHistoryEntry } from '../types'
import {
  clearRoutingHistory,
  getRoutingHistory,
} from '../services/routingHistoryService'
import { getMerchants } from '../services/merchantService'
import { formatCurrencyFromMinor } from '../utils/currency'
import { paginateRecords } from '../utils/tableHelpers'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import TablePagination from '../components/ui/TablePagination'
import RoutingSubNav from '../components/routing/RoutingSubNav'
import RoutingDecisionViewer from '../components/routing/RoutingDecisionViewer'

export default function RoutingHistory() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [merchantFilter, setMerchantFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'Payment Successful' | 'Payment Failed'
  >('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedEntry, setSelectedEntry] = useState<RoutingHistoryEntry | null>(
    null
  )
  const [confirmClear, setConfirmClear] = useState(false)

  const merchants = useMemo(() => getMerchants(), [])

  const entries = useMemo(() => {
    void refreshTick
    const list = getRoutingHistory(merchantFilter)
    const q = search.trim().toLowerCase()
    return list.filter((e) => {
      if (statusFilter !== 'ALL' && e.finalStatus !== statusFilter) return false
      if (q) {
        return (
          e.id.toLowerCase().includes(q) ||
          e.referenceId.toLowerCase().includes(q) ||
          e.merchantName.toLowerCase().includes(q) ||
          (e.finalGatewayName ?? '').toLowerCase().includes(q) ||
          e.strategyUsed.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [refreshTick, merchantFilter, statusFilter, search])

  const { items, totalItems, totalPages, safePage } = useMemo(
    () => paginateRecords(entries, page, pageSize),
    [entries, page, pageSize]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Routing History & Audit Management"
          description="Inspect historical routing decisions, rule traces, failover retries, and duplicate protection logs."
        />
        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2 text-xs font-semibold text-danger-700 hover:bg-danger-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear History
        </button>
      </div>

      <RoutingSubNav />

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search reference, gateway, strategy..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={merchantFilter}
            onChange={(e) => {
              setMerchantFilter(e.target.value)
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            <option value="ALL">All Merchants (Admin View)</option>
            {merchants.map((m) => (
              <option key={m.merchantId} value={m.merchantId}>
                {m.merchantName} ({m.merchantId})
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(
                e.target.value as 'ALL' | 'Payment Successful' | 'Payment Failed'
              )
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            <option value="ALL">All Outcomes</option>
            <option value="Payment Successful">Payment Successful</option>
            <option value="Payment Failed">Payment Failed</option>
          </select>
        </div>
      </Card>

      {/* History Table */}
      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Inbox className="h-9 w-9 text-navy-300" />
            <p className="mt-2 text-sm font-semibold text-navy-900">
              No routing decisions recorded
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-surface-300 bg-surface-100 font-semibold text-navy-600">
                    <th className="px-4 py-3">Reference / ID</th>
                    <th className="px-4 py-3">Merchant</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Strategy</th>
                    <th className="px-4 py-3">Selected Gateway</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Decision Viewer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-200">
                  {items.map((entry) => (
                    <tr
                      key={entry.id}
                      onClick={() => setSelectedEntry(entry)}
                      className="cursor-pointer hover:bg-surface-100"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-semibold text-navy-900">
                          {entry.referenceId}
                        </div>
                        <div className="font-mono text-[11px] text-navy-400">
                          {entry.id}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-navy-800">
                        {entry.merchantName}
                      </td>
                      <td className="px-4 py-3 font-semibold text-navy-900">
                        {formatCurrencyFromMinor(entry.amountMinor, entry.currency)}
                      </td>
                      <td className="px-4 py-3 text-navy-700">
                        {entry.strategyUsed}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary-700">
                        {entry.finalGatewayName ?? 'Blocked'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-semibold ${
                            entry.finalStatus === 'Payment Successful'
                              ? 'border-success-200 bg-success-50 text-success-700'
                              : 'border-danger-200 bg-danger-50 text-danger-700'
                          }`}
                        >
                          {entry.duplicateBlocked
                            ? 'Duplicate Blocked'
                            : entry.finalStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedEntry(entry)
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-surface-300 px-2.5 py-1 font-medium text-navy-700 hover:bg-surface-200"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <TablePagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(s) => {
                setPageSize(s)
                setPage(1)
              }}
            />
          </>
        )}
      </Card>

      {/* Routing Decision Viewer Drawer */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy-900/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-full w-full max-w-2xl flex-col bg-surface-50 shadow-modal">
            <div className="flex items-center justify-between border-b border-surface-300 px-6 py-4">
              <div>
                <h2 className="font-mono text-sm font-bold text-navy-900">
                  {selectedEntry.referenceId}
                </h2>
                <p className="text-xs text-navy-500">
                  {selectedEntry.merchantName} ·{' '}
                  {new Date(selectedEntry.timestamp).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="rounded-lg p-1.5 text-navy-400 hover:bg-surface-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <RoutingDecisionViewer
                decision={selectedEntry}
                currency={selectedEntry.currency}
              />
            </div>
          </div>
        </div>
      )}

      {/* Clear Confirmation */}
      {confirmClear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <h3 className="text-base font-semibold text-navy-900">
              Clear Routing History?
            </h3>
            <p className="mt-2 text-xs text-navy-600">
              This will clear saved simulated routing history records from localStorage.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-surface-300 px-4 py-2 text-xs font-medium text-navy-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearRoutingHistory()
                  setConfirmClear(false)
                  setRefreshTick((t) => t + 1)
                }}
                className="rounded-lg bg-danger-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Clear History
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
