import { useMemo, useState } from 'react'
import { Edit2, Layers, Plus, Trash2, UserPlus } from 'lucide-react'
import type { RoutingStrategy } from '../types'
import {
  assignMerchantToGroup,
  createMerchantGroup,
  deleteMerchantGroup,
  getMerchantGroups,
  removeMerchantFromGroup,
  updateMerchantGroup,
  type MerchantGroupWithPerformance,
} from '../services/merchantGroupService'
import { getMerchants } from '../services/merchantService'
import { formatInrFromPaise } from '../utils/currency'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'

const STRATEGIES: RoutingStrategy[] = [
  'Smart',
  'Weighted',
  'Priority',
  'Cost-Based',
  'Latency-Based',
  'Failover',
]

export default function MerchantGroups() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingGroup, setEditingGroup] =
    useState<MerchantGroupWithPerformance | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [strategy, setStrategy] = useState<RoutingStrategy>('Smart')
  const [fee, setFee] = useState('1.8')
  const [error, setError] = useState<string | null>(null)
  const [assignMerchantId, setAssignMerchantId] = useState<Record<string, string>>({})

  const groups = useMemo(() => {
    void refreshTick
    return getMerchantGroups()
  }, [refreshTick])

  const merchants = useMemo(() => {
    void refreshTick
    return getMerchants()
  }, [refreshTick])

  const openCreate = () => {
    setEditingGroup(null)
    setName('')
    setDescription('')
    setStrategy('Smart')
    setFee('1.8')
    setError(null)
    setIsFormOpen(true)
  }

  const openEdit = (g: MerchantGroupWithPerformance) => {
    setEditingGroup(g)
    setName(g.name)
    setDescription(g.description)
    setStrategy(g.defaultStrategy)
    setFee(String(g.defaultFeePercent))
    setError(null)
    setIsFormOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Group name is required.')
      return
    }
    if (editingGroup) {
      updateMerchantGroup(editingGroup.id, {
        name: name.trim(),
        description: description.trim(),
        defaultStrategy: strategy,
        defaultFeePercent: Number(fee) || 0,
      })
    } else {
      const res = createMerchantGroup({
        name,
        description,
        defaultStrategy: strategy,
        defaultFeePercent: Number(fee) || 0,
      })
      if (!res.success) {
        setError(res.error ?? 'Unable to create group.')
        return
      }
    }
    setIsFormOpen(false)
    setRefreshTick((t) => t + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Merchant Groups"
          description="Organize merchants into segments with group-level routing strategies, fees, and performance summaries."
        />
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          New Group
        </button>
      </div>

      {isFormOpen && (
        <Card className="p-5">
          <form onSubmit={handleSave} className="space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-navy-900">
              {editingGroup ? 'Edit Merchant Group' : 'Create Merchant Group'}
            </h2>
            {error && (
              <div className="rounded-lg border border-danger-200 bg-danger-50 p-2.5 text-danger-700">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Group Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Default Strategy
                </label>
                <select
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value as RoutingStrategy)}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {STRATEGIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Group Default Fee (%)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-lg border border-surface-300 px-3.5 py-2 font-medium text-navy-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white"
              >
                {editingGroup ? 'Save Group' : 'Create Group'}
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {groups.map((g) => {
          const availableMerchants = merchants.filter(
            (m) => !g.merchantIds.includes(m.merchantId)
          )
          const chosenMerchant =
            assignMerchantId[g.id] ?? availableMerchants[0]?.merchantId ?? ''

          return (
            <Card key={g.id} className="p-5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-primary-50 p-2 text-primary-600">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-navy-900">{g.name}</h3>
                    <p className="text-navy-500">{g.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(g)}
                    className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-100"
                    title="Edit Group"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteMerchantGroup(g.id)
                      setRefreshTick((t) => t + 1)
                    }}
                    className="rounded-md border border-danger-200 p-1.5 text-danger-600 hover:bg-danger-50"
                    title="Delete Group"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-surface-200 bg-surface-50 p-3">
                <div>
                  <dt className="text-navy-500">Volume</dt>
                  <dd className="mt-0.5 font-bold text-navy-900">
                    {formatInrFromPaise(g.totalVolumeMinor)}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Strategy / Fee</dt>
                  <dd className="mt-0.5 font-semibold text-navy-900">
                    {g.defaultStrategy} · {g.defaultFeePercent}%
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Avg Success</dt>
                  <dd className="mt-0.5 font-bold text-success-700">
                    {g.avgSuccessRate}%
                  </dd>
                </div>
              </dl>

              {/* Members */}
              <div className="mt-4">
                <p className="mb-1.5 font-semibold text-navy-700">
                  Merchants ({g.merchantIds.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {g.merchantIds.length === 0 ? (
                    <span className="text-navy-400">No merchants assigned.</span>
                  ) : (
                    g.merchantIds.map((mId) => {
                      const m = merchants.find((x) => x.merchantId === mId)
                      return (
                        <span
                          key={mId}
                          className="inline-flex items-center gap-1 rounded-full border border-surface-300 bg-surface-100 px-2.5 py-0.5 text-[11px] font-medium text-navy-800"
                        >
                          {m?.merchantName ?? mId}
                          <button
                            type="button"
                            onClick={() => {
                              removeMerchantFromGroup(mId, g.id)
                              setRefreshTick((t) => t + 1)
                            }}
                            className="ml-1 text-navy-400 hover:text-danger-600"
                            title="Remove from group"
                          >
                            ×
                          </button>
                        </span>
                      )
                    })
                  )}
                </div>
              </div>

              {availableMerchants.length > 0 && (
                <div className="mt-3 flex gap-2 border-t border-surface-200 pt-3">
                  <select
                    value={chosenMerchant}
                    onChange={(e) =>
                      setAssignMerchantId((prev) => ({
                        ...prev,
                        [g.id]: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs"
                  >
                    {availableMerchants.map((m) => (
                      <option key={m.merchantId} value={m.merchantId}>
                        {m.merchantName} ({m.merchantId})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!chosenMerchant) return
                      assignMerchantToGroup(chosenMerchant, g.id)
                      setRefreshTick((t) => t + 1)
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 font-semibold text-white hover:bg-navy-800"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
