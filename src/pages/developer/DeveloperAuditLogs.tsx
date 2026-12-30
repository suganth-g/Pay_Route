import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import { getDeveloperAuditLogs } from '../../services/developerAuditService'

export default function DeveloperAuditLogs() {
  const [search, setSearch] = useState('')
  const logs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return getDeveloperAuditLogs().filter((entry) => {
      if (!q) return true
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.resource.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.operator.toLowerCase().includes(q)
      )
    })
  }, [search])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer Audit & Activity Logs"
        description="Track simulated API key, webhook, delivery, retry, rate-limit, and settings changes."
      />

      <DeveloperSubNav />

      <Card>
        <div className="mb-4 max-w-md">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event ID, action, operator, resource..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-3 font-semibold">Event ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Action</th>
                <th className="pb-2.5 pr-3 font-semibold">Operator</th>
                <th className="pb-2.5 pr-3 font-semibold">Resource</th>
                <th className="pb-2.5 pr-3 font-semibold">Description</th>
                <th className="pb-2.5 font-semibold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-3 font-mono text-navy-900">{entry.id}</td>
                  <td className="py-3 pr-3 font-mono text-[11px] font-semibold text-primary-700">{entry.action}</td>
                  <td className="py-3 pr-3 text-navy-700">{entry.operator}</td>
                  <td className="py-3 pr-3 font-mono text-navy-600">{entry.resource}</td>
                  <td className="max-w-xs truncate py-3 pr-3 text-navy-600">{entry.description}</td>
                  <td className="py-3 text-navy-500">{entry.timestamp.slice(0, 19).replace('T', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
