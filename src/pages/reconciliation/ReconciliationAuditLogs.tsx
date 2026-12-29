import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ReconciliationSubNav from '../../components/reconciliation/ReconciliationSubNav'
import type { ReconciliationAuditEntry } from '../../types/reconciliation'
import { getReconAuditLogs } from '../../services/reconciliationAuditService'

const MODULES: (ReconciliationAuditEntry['module'] | 'ALL')[] = [
  'ALL',
  'Reconciliation',
  'Discrepancies',
  'Settlements',
  'Batches',
  'Configuration',
  'Reports',
]

export default function ReconciliationAuditLogs() {
  const [moduleFilter, setModuleFilter] = useState<ReconciliationAuditEntry['module'] | 'ALL'>('ALL')
  const [search, setSearch] = useState('')

  const logs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return getReconAuditLogs(moduleFilter).filter((entry) => {
      if (!q) return true
      return (
        entry.eventId.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        (entry.relatedRecordId ?? '').toLowerCase().includes(q)
      )
    })
  }, [moduleFilter, search])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reconciliation & Settlement Audit Logs"
        description="Append-only simulated audit trail across reconciliation runs, discrepancy actions, batches, and configuration updates."
      />

      <ReconciliationSubNav />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event ID, action, operator, or record ID..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs text-navy-900"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) =>
              setModuleFilter(e.target.value as ReconciliationAuditEntry['module'] | 'ALL')
            }
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-800"
          >
            {MODULES.map((m) => (
              <option key={m} value={m}>
                {m === 'ALL' ? 'All Modules' : m}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-3 font-semibold">Event ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Module</th>
                <th className="pb-2.5 pr-3 font-semibold">Action</th>
                <th className="pb-2.5 pr-3 font-semibold">Operator</th>
                <th className="pb-2.5 pr-3 font-semibold">Record ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Description</th>
                <th className="pb-2.5 font-semibold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {logs.map((entry) => (
                <tr key={entry.eventId} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-3 font-mono font-medium text-navy-900">
                    {entry.eventId}
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-md border border-surface-300 bg-surface-100 px-2 py-0.5 text-[11px] font-semibold text-navy-700">
                      {entry.module}
                    </span>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[11px] text-primary-700">
                    {entry.action}
                  </td>
                  <td className="py-3 pr-3 text-navy-700">{entry.actor}</td>
                  <td className="py-3 pr-3 font-mono text-navy-600">
                    {entry.relatedRecordId ?? '—'}
                  </td>
                  <td className="max-w-xs truncate py-3 pr-3 text-navy-600">
                    {entry.description}
                  </td>
                  <td className="py-3 text-navy-500">
                    {entry.timestamp.slice(0, 19).replace('T', ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
