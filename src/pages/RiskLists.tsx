import { useMemo, useState } from 'react'
import { Plus, Search, Trash2 } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../components/ui/Toast'
import RiskSubNav from '../components/risk/RiskSubNav'
import type {
  RiskEntityType,
  RiskListEntry,
  RiskListType,
} from '../types/riskFraud'
import {
  addRiskListEntry,
  deleteRiskListEntry,
  getRiskListEntries,
  toggleRiskListEntry,
} from '../services/riskRulesService'
import { cn } from '../utils/cn'

const ENTITY_TYPES: RiskEntityType[] = [
  'MERCHANT',
  'EMAIL',
  'DEVICE',
  'IP',
  'COUNTRY',
  'REFERENCE',
]

export default function RiskLists() {
  const [entries, setEntries] = useState<RiskListEntry[]>(() =>
    getRiskListEntries()
  )
  const [activeTab, setActiveTab] = useState<RiskListType>('BLOCKLIST')
  const [search, setSearch] = useState('')
  const [entityType, setEntityType] = useState<RiskEntityType>('EMAIL')
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')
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
    return entries.filter((entry) => {
      if (entry.listType !== activeTab) return false
      if (!q) return true
      return (
        entry.value.toLowerCase().includes(q) ||
        entry.entityType.toLowerCase().includes(q) ||
        entry.reason.toLowerCase().includes(q)
      )
    })
  }, [entries, activeTab, search])

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const res = addRiskListEntry({
      listType: activeTab,
      entityType,
      value,
      reason,
    })
    if (!res.success) {
      addToast(res.error ?? 'Could not add entry.', 'warning')
      return
    }
    setEntries(getRiskListEntries())
    setValue('')
    setReason('')
    addToast(
      `Added ${entityType} "${res.entry?.value}" to ${activeTab}.`,
      'success'
    )
  }

  const handleToggle = (entry: RiskListEntry) => {
    const updated = toggleRiskListEntry(entry.id)
    if (!updated) return
    setEntries(getRiskListEntries())
    addToast(
      `${updated.value} ${updated.active ? 'activated' : 'deactivated'}.`,
      'info'
    )
  }

  const handleDelete = (entry: RiskListEntry) => {
    if (!deleteRiskListEntry(entry.id)) return
    setEntries(getRiskListEntries())
    addToast(`Removed ${entry.value} from ${entry.listType}.`, 'info')
  }

  const blockCount = entries.filter((e) => e.listType === 'BLOCKLIST').length
  const allowCount = entries.filter((e) => e.listType === 'ALLOWLIST').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blocklist & Allowlist"
        description="Manage hard overrides for trusted or compromised merchants, emails, devices, IPs, countries, and references."
      />

      <RiskSubNav />

      {/* List Type Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('BLOCKLIST')}
          className={cn(
            'rounded-lg border px-4 py-2 text-xs font-semibold transition-colors',
            activeTab === 'BLOCKLIST'
              ? 'border-danger-200 bg-danger-50 text-danger-700'
              : 'border-surface-300 bg-surface-50 text-navy-600 hover:bg-surface-100'
          )}
        >
          Blocklist ({blockCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ALLOWLIST')}
          className={cn(
            'rounded-lg border px-4 py-2 text-xs font-semibold transition-colors',
            activeTab === 'ALLOWLIST'
              ? 'border-success-200 bg-success-50 text-success-700'
              : 'border-surface-300 bg-surface-50 text-navy-600 hover:bg-surface-100'
          )}
        >
          Allowlist ({allowCount})
        </button>
      </div>

      {/* Add Entry Form */}
      <Card>
        <h2 className="mb-4 text-sm font-semibold text-navy-900">
          Add to {activeTab === 'BLOCKLIST' ? 'Blocklist' : 'Allowlist'}
        </h2>
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Entity Type</span>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as RiskEntityType)}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
            >
              {ENTITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Entity Value</span>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={
                entityType === 'EMAIL'
                  ? 'user@example.com'
                  : entityType === 'IP'
                    ? '203.0.113.10'
                    : entityType === 'MERCHANT'
                      ? 'MER-101'
                      : 'Enter identifier'
              }
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Reason</span>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Document why this override exists"
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white',
              activeTab === 'BLOCKLIST'
                ? 'bg-danger-600 hover:bg-danger-700'
                : 'bg-success-600 hover:bg-success-700'
            )}
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </form>
      </Card>

      {/* Entries Table */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-navy-900">
            {activeTab === 'BLOCKLIST' ? 'Blocked' : 'Allowlisted'} Entities (
            {filtered.length})
          </h2>
          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter entries..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-1.5 pr-3 pl-9 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-4 font-semibold">Entity Type</th>
                <th className="pb-2.5 pr-4 font-semibold">Value</th>
                <th className="pb-2.5 pr-4 font-semibold">Reason</th>
                <th className="pb-2.5 pr-4 font-semibold">Added By</th>
                <th className="pb-2.5 pr-4 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-4">
                    <span className="rounded-md border border-surface-300 bg-surface-100 px-2 py-0.5 text-[11px] font-semibold text-navy-700">
                      {entry.entityType}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono font-medium text-navy-900">
                    {entry.value}
                  </td>
                  <td className="py-3 pr-4 text-navy-600">{entry.reason}</td>
                  <td className="py-3 pr-4 text-navy-500">{entry.createdBy}</td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleToggle(entry)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                        entry.active
                          ? 'bg-success-50 text-success-700 hover:bg-success-100'
                          : 'bg-surface-200 text-navy-600 hover:bg-surface-300'
                      }`}
                    >
                      {entry.active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => handleDelete(entry)}
                      className="rounded p-1.5 text-navy-400 hover:bg-danger-50 hover:text-danger-600"
                      aria-label={`Delete ${entry.value}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-xs text-navy-500"
                  >
                    No entries found for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
