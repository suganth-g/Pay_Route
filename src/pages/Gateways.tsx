import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  Edit2,
  Eye,
  Inbox,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react'
import type { ManagedGateway, ManagedGatewayStatus } from '../types'
import {
  createGateway,
  deleteGateway,
  getGateways,
  toggleGatewayEnabled,
  updateGateway,
  validateEnabledWeights,
  type CreateGatewayInput,
} from '../services/gatewayService'
import { paginateRecords } from '../utils/tableHelpers'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import TablePagination from '../components/ui/TablePagination'
import {
  CircuitBreakerBadge,
  GatewayStatusBadge,
} from '../components/gateways/GatewayStatusBadge'
import GatewayFormModal from '../components/gateways/GatewayFormModal'

type GatewaySortField =
  | 'name'
  | 'provider'
  | 'status'
  | 'successRate'
  | 'totalTransactions'
  | 'avgLatencyMs'
  | 'createdAt'

export default function Gateways() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | ManagedGatewayStatus>('ALL')
  const [sortField, setSortField] = useState<GatewaySortField>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)

  const [editingGateway, setEditingGateway] = useState<ManagedGateway | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ManagedGateway | null>(null)

  const gateways = useMemo(() => {
    void refreshTick
    return getGateways()
  }, [refreshTick])

  const weightStatus = useMemo(() => {
    void refreshTick
    return validateEnabledWeights()
  }, [refreshTick])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return gateways.filter((gw) => {
      if (statusFilter !== 'ALL' && gw.status !== statusFilter) return false
      if (q) {
        return (
          gw.name.toLowerCase().includes(q) ||
          gw.provider.toLowerCase().includes(q) ||
          gw.merchantCode.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [gateways, search, statusFilter])

  const sorted = useMemo(() => {
    const copy = [...filtered]
    copy.sort((a, b) => {
      let cmp = 0
      if (
        sortField === 'successRate' ||
        sortField === 'totalTransactions' ||
        sortField === 'avgLatencyMs'
      ) {
        cmp = a[sortField] - b[sortField]
      } else {
        cmp = String(a[sortField]).localeCompare(String(b[sortField]))
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return copy
  }, [filtered, sortField, sortDir])

  const { items: paginated, totalItems, totalPages, safePage } = useMemo(
    () => paginateRecords(sorted, page, pageSize),
    [sorted, page, pageSize]
  )

  const handleSort = (field: GatewaySortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const renderSortIcon = (field: GatewaySortField) => {
    if (sortField !== field) {
      return <ArrowDownUp className="h-3 w-3 text-navy-400" />
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-primary-600" />
    ) : (
      <ArrowDown className="h-3 w-3 text-primary-600" />
    )
  }

  const handleSaveGateway = (data: CreateGatewayInput) => {
    if (editingGateway) {
      updateGateway(editingGateway.id, data)
    } else {
      createGateway(data)
    }
    setIsModalOpen(false)
    setEditingGateway(null)
    setRefreshTick((t) => t + 1)
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    deleteGateway(deleteTarget.id)
    setDeleteTarget(null)
    setRefreshTick((t) => t + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Gateway Management"
          description="Configure simulated payment gateways, priorities, weights, fees, transaction limits, and health thresholds."
        />
        <button
          type="button"
          onClick={() => {
            setEditingGateway(null)
            setIsModalOpen(true)
          }}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Add Gateway
        </button>
      </div>

      {/* Weight & Simulation Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-300 bg-surface-50 px-4 py-3 text-xs">
        <span className="text-navy-600">
          Simulated Gateway Registry ·{' '}
          <strong className="text-navy-900">{gateways.length}</strong> configured (
          <strong className="text-navy-900">
            {gateways.filter((g) => g.enabled).length}
          </strong>{' '}
          enabled)
        </span>
        <span
          className={`rounded-full border px-3 py-1 font-semibold ${
            weightStatus.valid
              ? 'border-success-200 bg-success-50 text-success-700'
              : 'border-warning-200 bg-warning-50 text-warning-700'
          }`}
        >
          Enabled Weight Total: {weightStatus.total}%{' '}
          {weightStatus.valid ? '(Valid)' : '(Should equal 100% for Weighted Routing)'}
        </span>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search gateway name, provider, merchant code..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pl-9 pr-3 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'ALL' | ManagedGatewayStatus)
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Degraded">Degraded</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </Card>

      {/* Gateways Table */}
      <Card className="overflow-hidden">
        {paginated.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Inbox className="h-9 w-9 text-navy-300" />
            <p className="mt-2 text-sm font-semibold text-navy-900">
              No gateways match your filters
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-surface-300 bg-surface-100 font-semibold text-navy-600">
                    {(
                      [
                        ['name', 'Gateway'],
                        ['provider', 'Provider'],
                        ['status', 'Status'],
                        ['successRate', 'Success Rate'],
                        ['totalTransactions', 'Volume (Txns)'],
                        ['avgLatencyMs', 'Avg Latency'],
                        ['createdAt', 'Created'],
                      ] as [GatewaySortField, string][]
                    ).map(([field, label]) => (
                      <th key={field} className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort(field)}
                          className="inline-flex items-center gap-1 hover:text-navy-900"
                        >
                          {label}
                          {renderSortIcon(field)}
                        </button>
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-200">
                  {paginated.map((gw) => (
                    <tr key={gw.id} className="hover:bg-surface-100">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-navy-900">{gw.name}</div>
                        <div className="font-mono text-[11px] text-navy-400">
                          {gw.merchantCode}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-navy-800">
                        {gw.provider}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <GatewayStatusBadge status={gw.status} />
                          <CircuitBreakerBadge state={gw.circuitBreaker} />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-navy-900">
                        {gw.successRate}%
                      </td>
                      <td className="px-4 py-3 font-mono text-navy-800">
                        {gw.totalTransactions.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-navy-700">
                        {gw.avgLatencyMs} ms
                      </td>
                      <td className="px-4 py-3 text-navy-600">
                        {gw.createdAt.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/gateways/${gw.id}`}
                            className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                            title="View Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              toggleGatewayEnabled(gw.id)
                              setRefreshTick((t) => t + 1)
                            }}
                            className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                            title={gw.enabled ? 'Disable Gateway' : 'Enable Gateway'}
                          >
                            <Power
                              className={`h-3.5 w-3.5 ${
                                gw.enabled ? 'text-success-600' : 'text-navy-400'
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGateway(gw)
                              setIsModalOpen(true)
                            }}
                            className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                            title="Edit Gateway"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(gw)}
                            className="rounded-md border border-danger-200 p-1.5 text-danger-600 hover:bg-danger-50"
                            title="Delete Gateway"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-surface-200 md:hidden">
              {paginated.map((gw) => (
                <div key={gw.id} className="space-y-2 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-navy-900">{gw.name}</p>
                      <p className="text-navy-500">{gw.provider}</p>
                    </div>
                    <GatewayStatusBadge status={gw.status} />
                  </div>
                  <div className="flex items-center justify-between text-navy-700">
                    <span>Success: {gw.successRate}%</span>
                    <span>Latency: {gw.avgLatencyMs} ms</span>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Link
                      to={`/gateways/${gw.id}`}
                      className="rounded border border-surface-300 px-2.5 py-1 font-medium text-navy-700"
                    >
                      Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGateway(gw)
                        setIsModalOpen(true)
                      }}
                      className="rounded border border-surface-300 px-2.5 py-1 font-medium text-navy-700"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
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

      {isModalOpen && (
        <GatewayFormModal
          initialGateway={editingGateway}
          onClose={() => {
            setIsModalOpen(false)
            setEditingGateway(null)
          }}
          onSave={handleSaveGateway}
        />
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <h3 className="text-base font-semibold text-navy-900">
              Delete Simulated Gateway?
            </h3>
            <p className="mt-2 text-xs text-navy-600">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> from
              your simulated gateway registry?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-surface-300 px-4 py-2 text-xs font-medium text-navy-700 hover:bg-surface-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-danger-600 px-4 py-2 text-xs font-semibold text-white hover:bg-danger-700"
              >
                Delete Gateway
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
