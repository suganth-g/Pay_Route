import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownUp,
  BarChart2,
  ClipboardCheck,
  Edit2,
  Eye,
  History,
  Inbox,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  Power,
  Search,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react'
import {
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
import {
  createMerchant,
  deleteMerchant,
  getMerchantDashboardSummary,
  getMerchants,
  transitionMerchantStatus,
  updateMerchant,
  type ManagedMerchant,
  type MerchantCategory,
  type MerchantStatus,
  type MerchantWithStats,
} from '../services/merchantService'
import { getMerchantGroups } from '../services/merchantGroupService'
import {
  filterRecordsByTenant,
  getSimulatedTenantContext,
  setSimulatedTenantContext,
} from '../utils/tenantContext'
import { formatInrFromPaise } from '../utils/currency'
import { paginateRecords } from '../utils/tableHelpers'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import TablePagination from '../components/ui/TablePagination'
import MerchantFormModal from '../components/merchants/MerchantFormModal'
import MerchantDetailsDrawer from '../components/merchants/MerchantDetailsDrawer'
import MerchantStatusBadge from '../components/merchants/MerchantStatusBadge'

type SortField =
  | 'merchantId'
  | 'merchantName'
  | 'businessCategory'
  | 'registrationDate'
  | 'transactionVolumeMinor'
  | 'transactionCount'
  | 'status'

const CATEGORIES: ('ALL' | MerchantCategory)[] = [
  'ALL',
  'E-Commerce',
  'SaaS',
  'Food & Delivery',
  'Travel & Hospitality',
  'EdTech',
  'Fintech',
  'Retail',
]

const STATUSES: ('ALL' | MerchantStatus)[] = [
  'ALL',
  'Active',
  'Pending',
  'Under Review',
  'Approved',
  'Suspended',
  'Inactive',
  'Draft',
  'Rejected',
]

const PIE_COLORS = ['#10b981', '#f59e0b', '#4f46e5', '#9333ea', '#627d98', '#ef4444']

export default function Merchants() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | MerchantStatus>('ALL')
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | MerchantCategory>('ALL')
  const [groupFilter, setGroupFilter] = useState<string>('ALL')
  const [tenantId, setTenantId] = useState<string>(
    () => getSimulatedTenantContext().activeTenantId
  )
  const [sortField, setSortField] = useState<SortField>('merchantId')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingMerchant, setEditingMerchant] = useState<ManagedMerchant | null>(null)
  const [viewingMerchant, setViewingMerchant] = useState<MerchantWithStats | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MerchantWithStats | null>(null)

  const allMerchants = useMemo(() => {
    void refreshTick
    return getMerchants()
  }, [refreshTick])

  const summary = useMemo(() => {
    void refreshTick
    return getMerchantDashboardSummary()
  }, [refreshTick])

  const groups = useMemo(() => {
    void refreshTick
    return getMerchantGroups()
  }, [refreshTick])

  const tenantScopedMerchants = useMemo(
    () => filterRecordsByTenant(allMerchants, tenantId),
    [allMerchants, tenantId]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tenantScopedMerchants.filter((m) => {
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false
      if (categoryFilter !== 'ALL' && m.businessCategory !== categoryFilter) {
        return false
      }
      if (groupFilter !== 'ALL' && m.groupId !== groupFilter) return false
      if (q) {
        return (
          m.merchantId.toLowerCase().includes(q) ||
          m.merchantName.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [tenantScopedMerchants, search, statusFilter, categoryFilter, groupFilter])

  const sorted = useMemo(() => {
    const copy = [...filtered]
    copy.sort((a, b) => {
      let cmp = 0
      if (
        sortField === 'transactionVolumeMinor' ||
        sortField === 'transactionCount'
      ) {
        cmp = a[sortField] - b[sortField]
      } else {
        cmp = String(a[sortField]).localeCompare(String(b[sortField]))
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return copy
  }, [filtered, sortField, sortDir])

  const { items: pageItems, totalItems, totalPages, safePage } = useMemo(
    () => paginateRecords(sorted, page, pageSize),
    [sorted, page, pageSize]
  )

  const statusChartData = useMemo(() => {
    const map = new Map<string, number>()
    for (const m of tenantScopedMerchants) {
      map.set(m.status, (map.get(m.status) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }))
  }, [tenantScopedMerchants])

  const volumeChartData = useMemo(
    () =>
      tenantScopedMerchants.map((m) => ({
        name: m.merchantName.split(' ')[0],
        volumeMajor: Math.round(m.transactionVolumeMinor / 100),
      })),
    [tenantScopedMerchants]
  )

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
    setPage(1)
  }

  const handleSave = (
    data: Omit<ManagedMerchant, 'registrationDate' | 'isSimulated'>
  ) => {
    if (editingMerchant) {
      updateMerchant(editingMerchant.merchantId, data)
    } else {
      createMerchant(data)
    }
    setIsModalOpen(false)
    setEditingMerchant(null)
    setRefreshTick((t) => t + 1)
  }

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
        <PageHeader
          title="Merchant Administration Dashboard"
          description="Onboard, verify, group, configure, and monitor simulated merchants across PayRoute."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/merchants/onboarding"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Onboard Merchant
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingMerchant(null)
              setIsModalOpen(true)
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 text-xs font-semibold text-navy-800 hover:bg-surface-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Quick Add
          </button>
        </div>
      </div>

      {/* Sub-module Navigation Pills + Simulated Tenant Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-300 bg-surface-50 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/merchants/verification"
            className="inline-flex items-center gap-1.5 rounded-lg border border-warning-200 bg-warning-50 px-3 py-1.5 font-semibold text-warning-800 hover:bg-warning-100"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Verification Queue ({summary.pendingApprovals})
          </Link>
          <Link
            to="/merchants/groups"
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-100 px-3 py-1.5 font-medium text-navy-700 hover:bg-surface-200"
          >
            <Layers className="h-3.5 w-3.5" />
            Groups ({groups.length})
          </Link>
          <Link
            to="/merchants/analytics"
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-100 px-3 py-1.5 font-medium text-navy-700 hover:bg-surface-200"
          >
            <BarChart2 className="h-3.5 w-3.5" />
            Merchant Analytics
          </Link>
          <Link
            to="/merchants/audit-logs"
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-100 px-3 py-1.5 font-medium text-navy-700 hover:bg-surface-200"
          >
            <History className="h-3.5 w-3.5" />
            Audit Logs
          </Link>
        </div>

        {/* Simulated Multi-Tenant Isolation Switcher */}
        <div className="flex items-center gap-2">
          <Shield className="h-3.5 w-3.5 text-primary-600" />
          <span className="font-medium text-navy-600">Simulated Tenant View:</span>
          <select
            value={tenantId}
            onChange={(e) => {
              const val = e.target.value
              const target = allMerchants.find((m) => m.merchantId === val)
              setSimulatedTenantContext(val, target?.merchantName)
              setTenantId(val)
              setPage(1)
            }}
            aria-label="Simulated tenant isolation view"
            className="rounded-md border border-surface-300 bg-surface-50 px-2.5 py-1 text-xs font-semibold text-navy-800"
          >
            <option value="ALL">Platform Admin (All Merchants)</option>
            {allMerchants.map((m) => (
              <option key={m.merchantId} value={m.merchantId}>
                Tenant: {m.merchantName} ({m.merchantId})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-8">
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Total Merchants</p>
          <p className="mt-1 text-lg font-bold text-navy-900">
            {summary.totalMerchants}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Active</p>
          <p className="mt-1 text-lg font-bold text-success-700">
            {summary.activeMerchants}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Inactive</p>
          <p className="mt-1 text-lg font-bold text-navy-600">
            {summary.inactiveMerchants}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Pending Approvals</p>
          <p className="mt-1 text-lg font-bold text-warning-700">
            {summary.pendingApprovals}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Suspended</p>
          <p className="mt-1 text-lg font-bold text-purple-700">
            {summary.suspendedMerchants}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Total Volume</p>
          <p className="mt-1 text-base font-bold text-primary-700">
            {formatInrFromPaise(summary.totalVolumeMinor)}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Success Rate</p>
          <p className="mt-1 text-lg font-bold text-success-700">
            {summary.successRate}%
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-navy-500">Failure Rate</p>
          <p className="mt-1 text-lg font-bold text-danger-600">
            {summary.failureRate}%
          </p>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Merchant Volume Activity (Simulated)
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volumeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Bar dataKey="volumeMajor" name="Volume" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Merchant Status Distribution
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={76}
                >
                  {statusChartData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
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

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search ID, name, or email..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pl-9 pr-3 text-sm text-navy-900"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'ALL' | MerchantStatus)
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'All Statuses' : s}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as 'ALL' | MerchantCategory)
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Categories' : c}
              </option>
            ))}
          </select>
          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value)
              setPage(1)
            }}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            <option value="ALL">All Groups</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Merchant Table */}
      <Card className="overflow-hidden">
        {pageItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Inbox className="h-9 w-9 text-navy-300" />
            <p className="mt-2 text-sm font-semibold text-navy-900">
              No merchants match your filters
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
                        ['merchantId', 'Merchant ID'],
                        ['merchantName', 'Merchant Name'],
                        ['businessCategory', 'Category'],
                        ['registrationDate', 'Registered'],
                        ['transactionVolumeMinor', 'Volume'],
                        ['transactionCount', 'Txns'],
                        ['status', 'Status'],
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
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-200">
                  {pageItems.map((m) => (
                    <tr key={m.merchantId} className="hover:bg-surface-100">
                      <td className="px-4 py-3 font-mono font-semibold text-navy-900">
                        <Link
                          to={`/merchants/${m.merchantId}`}
                          className="text-primary-600 hover:underline"
                        >
                          {m.merchantId}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-navy-900">
                        <Link
                          to={`/merchants/${m.merchantId}`}
                          className="hover:text-primary-600"
                        >
                          {m.merchantName}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-navy-700">
                        {m.businessCategory}
                      </td>
                      <td className="px-4 py-3 text-navy-600">
                        {m.registrationDate}
                      </td>
                      <td className="px-4 py-3 font-semibold text-navy-900">
                        {formatInrFromPaise(m.transactionVolumeMinor)}
                      </td>
                      <td className="px-4 py-3 font-mono text-navy-800">
                        {m.transactionCount}
                      </td>
                      <td className="px-4 py-3">
                        <MerchantStatusBadge status={m.status} />
                      </td>
                      <td className="px-4 py-3 text-navy-600">{m.email}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/merchants/${m.merchantId}`}
                            title="Open Full Merchant Profile"
                            className="rounded-md border border-primary-200 bg-primary-50 px-2 py-1 font-semibold text-primary-700 hover:bg-primary-100"
                          >
                            Profile
                          </Link>
                          <button
                            type="button"
                            onClick={() => setViewingMerchant(m)}
                            title="Quick View Drawer"
                            className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {m.status === 'Active' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  transitionMerchantStatus(m.merchantId, 'Inactive')
                                  setRefreshTick((t) => t + 1)
                                }}
                                title="Deactivate Merchant"
                                className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                              >
                                <Power className="h-3.5 w-3.5 text-success-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  transitionMerchantStatus(m.merchantId, 'Suspended')
                                  setRefreshTick((t) => t + 1)
                                }}
                                title="Suspend Merchant"
                                className="rounded-md border border-purple-200 p-1.5 text-purple-700 hover:bg-purple-50"
                              >
                                <PauseCircle className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : m.status === 'Suspended' ? (
                            <button
                              type="button"
                              onClick={() => {
                                transitionMerchantStatus(m.merchantId, 'Active')
                                setRefreshTick((t) => t + 1)
                              }}
                              title="Reactivate Merchant"
                              className="rounded-md border border-success-200 p-1.5 text-success-700 hover:bg-success-50"
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                            </button>
                          ) : m.status !== 'Rejected' ? (
                            <button
                              type="button"
                              onClick={() => {
                                transitionMerchantStatus(m.merchantId, 'Active')
                                setRefreshTick((t) => t + 1)
                              }}
                              title="Activate Merchant"
                              className="rounded-md border border-surface-300 p-1.5 text-navy-400 hover:bg-surface-200"
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMerchant(m)
                              setIsModalOpen(true)
                            }}
                            title="Edit Merchant"
                            className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(m)}
                            title="Delete Merchant"
                            className="rounded-md border border-danger-200 p-1.5 text-danger-600 hover:bg-danger-50"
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
              {pageItems.map((m) => (
                <div key={m.merchantId} className="space-y-2 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/merchants/${m.merchantId}`}
                        className="font-semibold text-primary-700"
                      >
                        {m.merchantName}
                      </Link>
                      <p className="font-mono text-[11px] text-navy-500">
                        {m.merchantId} · {m.businessCategory}
                      </p>
                    </div>
                    <MerchantStatusBadge status={m.status} />
                  </div>
                  <div className="flex items-center justify-between text-navy-700">
                    <span>{formatInrFromPaise(m.transactionVolumeMinor)}</span>
                    <span>{m.transactionCount} txns</span>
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
        <MerchantFormModal
          initialMerchant={editingMerchant}
          onClose={() => {
            setIsModalOpen(false)
            setEditingMerchant(null)
          }}
          onSave={handleSave}
        />
      )}

      <MerchantDetailsDrawer
        merchant={viewingMerchant}
        onClose={() => setViewingMerchant(null)}
      />

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <h3 className="text-base font-semibold text-navy-900">
              Delete Merchant?
            </h3>
            <p className="mt-2 text-xs text-navy-600">
              Are you sure you want to remove{' '}
              <strong>{deleteTarget.merchantName}</strong> (
              {deleteTarget.merchantId})?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-surface-300 px-4 py-2 text-xs font-medium text-navy-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteMerchant(deleteTarget.merchantId)
                  setDeleteTarget(null)
                  setRefreshTick((t) => t + 1)
                }}
                className="rounded-lg bg-danger-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Delete Merchant
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
