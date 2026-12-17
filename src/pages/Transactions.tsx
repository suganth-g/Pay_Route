import { useMemo, useState } from 'react'
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  GatewayId,
  PaymentLifecycleStage,
  SimulatedTransaction,
  SimulationPaymentMethod,
} from '../types'
import { getTransactions } from '../services/simulationService'
import { getAppSettings } from '../services/settingsService'
import { ALL_LIFECYCLE_STAGES } from '../utils/lifecycleHelpers'
import { formatCurrencyFromMinor } from '../utils/currency'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import LifecycleStatusBadge from '../components/ui/LifecycleStatusBadge'
import TransactionDetailsDrawer from '../components/transactions/TransactionDetailsDrawer'

type SortField =
  | 'id'
  | 'merchantName'
  | 'amountMinor'
  | 'gateway'
  | 'status'
  | 'createdAt'
  | 'processingDurationMs'

type SortDirection = 'asc' | 'desc'

const PAYMENT_METHODS: ('ALL' | SimulationPaymentMethod)[] = [
  'ALL',
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]

const GATEWAYS: ('ALL' | GatewayId)[] = ['ALL', 'Gateway A', 'Gateway B', 'Gateway C']

export default function Transactions() {
  const displayDefaults = getAppSettings().paymentDisplay
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentLifecycleStage>('ALL')
  const [gatewayFilter, setGatewayFilter] = useState<'ALL' | GatewayId>('ALL')
  const [methodFilter, setMethodFilter] = useState<'ALL' | SimulationPaymentMethod>(
    displayDefaults.defaultPaymentMethodFilter
  )
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [sortField, setSortField] = useState<SortField>(displayDefaults.defaultSortField)
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [pageSize, setPageSize] = useState<number>(displayDefaults.transactionPageSize)
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedTransaction, setSelectedTransaction] =
    useState<SimulatedTransaction | null>(null)

  const filteredTransactions = useMemo(() => {
    return getTransactions({
      search,
      status: statusFilter,
      gateway: gatewayFilter,
      paymentMethod: methodFilter,
      dateFrom,
      dateTo,
    })
  }, [search, statusFilter, gatewayFilter, methodFilter, dateFrom, dateTo])

  const sortedTransactions = useMemo(() => {
    const copy = [...filteredTransactions]
    copy.sort((a, b) => {
      let cmp = 0
      if (sortField === 'amountMinor' || sortField === 'processingDurationMs') {
        cmp = a[sortField] - b[sortField]
      } else {
        cmp = String(a[sortField]).localeCompare(String(b[sortField]))
      }
      return sortDirection === 'asc' ? cmp : -cmp
    })
    return copy
  }, [filteredTransactions, sortField, sortDirection])

  const totalPages = Math.max(1, Math.ceil(sortedTransactions.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedTransactions = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedTransactions.slice(start, start + pageSize)
  }, [sortedTransactions, safePage, pageSize])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
    setCurrentPage(1)
  }

  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('ALL')
    setGatewayFilter('ALL')
    setMethodFilter('ALL')
    setDateFrom('')
    setDateTo('')
    setCurrentPage(1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Transactions"
          description="Inspect simulated payment transactions, lifecycle stages, gateway routing outcomes, and journey timelines."
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
            Simulated Ledger · LocalStorage
          </span>
          <Link
            to="/simulator"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-700"
          >
            <Play className="h-3.5 w-3.5" />
            New Simulation
          </Link>
        </div>
      </div>

      {/* Filters Card */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search ID, reference, merchant..."
              aria-label="Search transactions"
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pl-9 pr-3 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'ALL' | PaymentLifecycleStage)
              setCurrentPage(1)
            }}
            aria-label="Filter by status"
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800 focus:border-primary-500 focus:outline-none"
          >
            <option value="ALL">All Lifecycle Statuses</option>
            {ALL_LIFECYCLE_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>

          <select
            value={gatewayFilter}
            onChange={(e) => {
              setGatewayFilter(e.target.value as 'ALL' | GatewayId)
              setCurrentPage(1)
            }}
            aria-label="Filter by gateway"
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800 focus:border-primary-500 focus:outline-none"
          >
            {GATEWAYS.map((gw) => (
              <option key={gw} value={gw}>
                {gw === 'ALL' ? 'All Gateways' : gw}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value as 'ALL' | SimulationPaymentMethod)
              setCurrentPage(1)
            }}
            aria-label="Filter by payment method"
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800 focus:border-primary-500 focus:outline-none"
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m === 'ALL' ? 'All Methods' : m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-medium text-navy-700 transition-colors hover:bg-surface-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>

        {/* Date Range Row */}
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-surface-200 pt-3 text-xs text-navy-600">
          <span className="font-medium">Created Date Range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value)
              setCurrentPage(1)
            }}
            aria-label="Date from"
            className="rounded-md border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs text-navy-800"
          />
          <span>to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value)
              setCurrentPage(1)
            }}
            aria-label="Date to"
            className="rounded-md border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs text-navy-800"
          />
          <span className="ml-auto text-xs text-navy-500">
            Showing {sortedTransactions.length} simulated transaction
            {sortedTransactions.length === 1 ? '' : 's'}
          </span>
        </div>
      </Card>

      {/* Transactions Table / Mobile Cards */}
      <Card className="overflow-hidden">
        {paginatedTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <Inbox className="h-10 w-10 text-navy-300" />
            <h3 className="mt-3 text-sm font-semibold text-navy-900">
              No simulated transactions match your filters
            </h3>
            <p className="mt-1 text-xs text-navy-500">
              Try clearing your filters or run a new payment simulation.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-300 bg-surface-100 text-xs font-semibold text-navy-600">
                    {(
                      [
                        ['id', 'Transaction ID'],
                        ['merchantName', 'Merchant'],
                        ['amountMinor', 'Amount'],
                        ['gateway', 'Gateway'],
                        ['status', 'Status'],
                        ['createdAt', 'Created Date'],
                        ['processingDurationMs', 'Duration'],
                      ] as [SortField, string][]
                    ).map(([field, label]) => (
                      <th key={field} className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort(field)}
                          className="inline-flex items-center gap-1 hover:text-navy-900"
                        >
                          {label}
                          <ArrowDownUp className="h-3 w-3 text-navy-400" />
                        </button>
                      </th>
                    ))}
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-200">
                  {paginatedTransactions.map((txn) => (
                    <tr
                      key={txn.id}
                      onClick={() => setSelectedTransaction(txn)}
                      className="cursor-pointer transition-colors hover:bg-surface-100"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold text-navy-900">
                          {txn.id}
                        </div>
                        <div className="font-mono text-[11px] text-navy-400">
                          {txn.referenceId}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-navy-800">
                        {txn.merchantName}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-navy-900">
                        {formatCurrencyFromMinor(txn.amountMinor, txn.currency)}{' '}
                        <span className="font-normal text-navy-400">{txn.currency}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-navy-700">{txn.gateway}</td>
                      <td className="px-4 py-3">
                        <LifecycleStatusBadge status={txn.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-navy-600">
                        {new Date(txn.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-navy-700">
                        {txn.processingDurationMs} ms
                      </td>
                      <td className="px-4 py-3 text-xs text-navy-600">
                        {txn.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedTransaction(txn)
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-surface-300 bg-surface-50 px-2.5 py-1 text-xs font-medium text-navy-700 hover:bg-surface-200"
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

            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-surface-200 md:hidden">
              {paginatedTransactions.map((txn) => (
                <div
                  key={txn.id}
                  onClick={() => setSelectedTransaction(txn)}
                  className="cursor-pointer space-y-2 p-4 hover:bg-surface-100"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-navy-900">
                        {txn.id}
                      </p>
                      <p className="text-xs font-medium text-navy-700">
                        {txn.merchantName}
                      </p>
                    </div>
                    <LifecycleStatusBadge status={txn.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-navy-600">
                    <span className="font-semibold text-navy-900">
                      {formatCurrencyFromMinor(txn.amountMinor, txn.currency)} ({txn.currency})
                    </span>
                    <span>
                      {txn.paymentMethod} · {txn.gateway}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-navy-400">
                    <span>
                      {new Date(txn.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="font-mono">{txn.processingDurationMs} ms</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-200 bg-surface-50 px-4 py-3 text-xs text-navy-600">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value))
                    setCurrentPage(1)
                  }}
                  aria-label="Rows per page"
                  className="rounded-md border border-surface-300 bg-surface-50 px-2 py-1 text-xs text-navy-800"
                >
                  {[5, 8, 15].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="rounded-md border border-surface-300 p-1 text-navy-700 hover:bg-surface-100 disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-md border border-surface-300 p-1 text-navy-700 hover:bg-surface-100 disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Transaction Details Drawer */}
      <TransactionDetailsDrawer
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  )
}
