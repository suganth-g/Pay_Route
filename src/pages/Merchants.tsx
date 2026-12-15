import { useMemo, useState } from 'react'
import {
  ArrowDownUp,
  Edit2,
  Eye,
  Inbox,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react'
import {
  createMerchant,
  deleteMerchant,
  getMerchants,
  updateMerchant,
  type ManagedMerchant,
  type MerchantCategory,
  type MerchantStatus,
  type MerchantWithStats,
} from '../services/merchantService'
import { formatInrFromPaise } from '../utils/currency'
import { paginateRecords } from '../utils/tableHelpers'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import TablePagination from '../components/ui/TablePagination'
import MerchantFormModal from '../components/merchants/MerchantFormModal'
import MerchantDetailsDrawer from '../components/merchants/MerchantDetailsDrawer'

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
]

export default function Merchants() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | MerchantStatus>('ALL')
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | MerchantCategory>('ALL')
  const [sortField, setSortField] = useState<SortField>('merchantId')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingMerchant, setEditingMerchant] = useState<ManagedMerchant | null>(null)
  const [viewingMerchant, setViewingMerchant] = useState<MerchantWithStats | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MerchantWithStats | null>(null)

  const allMerchants = useMemo(() => {
    void refreshTick
    return getMerchants()
  }, [refreshTick])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allMerchants.filter((m) => {
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false
      if (categoryFilter !== 'ALL' && m.businessCategory !== categoryFilter) {
        return false
      }
      if (q) {
        return (
          m.merchantId.toLowerCase().includes(q) ||
          m.merchantName.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [allMerchants, search, statusFilter, categoryFilter])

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

  const totalVolumeMinor = useMemo(
    () => allMerchants.reduce((s, m) => s + m.transactionVolumeMinor, 0),
    [allMerchants]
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
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Merchants"
          description="Manage simulated merchant accounts, statuses, categories, and transaction statistics."
        />
        <button
          type="button"
          onClick={() => {
            setEditingMerchant(null)
            setIsModalOpen(true)
          }}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Add Merchant
        </button>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-navy-500">Total Merchants</p>
          <p className="mt-1 text-xl font-bold text-navy-900">
            {allMerchants.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Active Merchants</p>
          <p className="mt-1 text-xl font-bold text-success-700">
            {allMerchants.filter((m) => m.status === 'Active').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Inactive Merchants</p>
          <p className="mt-1 text-xl font-bold text-navy-600">
            {allMerchants.filter((m) => m.status === 'Inactive').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Total Merchant Volume</p>
          <p className="mt-1 text-xl font-bold text-primary-700">
            {formatInrFromPaise(totalVolumeMinor)}
          </p>
        </Card>
      </div>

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
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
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
            <div className="overflow-x-auto">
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
                        {m.merchantId}
                      </td>
                      <td className="px-4 py-3 font-medium text-navy-900">
                        {m.merchantName}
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
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-semibold ${
                            m.status === 'Active'
                              ? 'border-success-200 bg-success-50 text-success-700'
                              : 'border-surface-300 bg-surface-200 text-navy-600'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-navy-600">{m.email}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingMerchant(m)}
                            title="View Merchant Details"
                            className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateMerchant(m.merchantId, {
                                status:
                                  m.status === 'Active' ? 'Inactive' : 'Active',
                              })
                              setRefreshTick((t) => t + 1)
                            }}
                            title={
                              m.status === 'Active'
                                ? 'Deactivate Merchant'
                                : 'Activate Merchant'
                            }
                            className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-200"
                          >
                            <Power
                              className={`h-3.5 w-3.5 ${
                                m.status === 'Active'
                                  ? 'text-success-600'
                                  : 'text-navy-400'
                              }`}
                            />
                          </button>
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
