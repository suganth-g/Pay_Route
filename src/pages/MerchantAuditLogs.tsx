import { useMemo, useState } from 'react'
import { History, Inbox, Search } from 'lucide-react'
import type { MerchantAuditEventType } from '../types'
import { getMerchantAuditLogs } from '../services/merchantAuditService'
import { getMerchants } from '../services/merchantService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'

const EVENT_TYPES: ('ALL' | MerchantAuditEventType)[] = [
  'ALL',
  'MERCHANT_CREATED',
  'PROFILE_UPDATED',
  'STATUS_CHANGED',
  'VERIFICATION_ACTION',
  'GATEWAY_ASSIGNED',
  'ROUTING_UPDATED',
  'PAYMENT_CONFIG_UPDATED',
  'LIMITS_MODIFIED',
  'GROUP_UPDATED',
]

export default function MerchantAuditLogs() {
  const [merchantFilter, setMerchantFilter] = useState<string>('ALL')
  const [eventFilter, setEventFilter] = useState<'ALL' | MerchantAuditEventType>('ALL')
  const [search, setSearch] = useState('')

  const merchants = useMemo(() => getMerchants(), [])
  const logs = useMemo(() => {
    const raw = getMerchantAuditLogs(merchantFilter)
    const q = search.trim().toLowerCase()
    return raw.filter((l) => {
      if (eventFilter !== 'ALL' && l.eventType !== eventFilter) return false
      if (q) {
        return (
          l.eventId.toLowerCase().includes(q) ||
          l.merchantName.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [merchantFilter, eventFilter, search])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <PageHeader
          title="Merchant Audit Logs"
          description="Append-only simulated audit trail tracking merchant onboarding, status transitions, verification, and configuration updates."
        />
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-surface-300 bg-surface-50 px-3 py-1 text-xs font-medium text-navy-600">
          <History className="h-3.5 w-3.5 text-primary-600" />
          Append-Only Audit Trail
        </span>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event ID, merchant, description..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={merchantFilter}
            onChange={(e) => setMerchantFilter(e.target.value)}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            <option value="ALL">All Merchants</option>
            {merchants.map((m) => (
              <option key={m.merchantId} value={m.merchantId}>
                {m.merchantName} ({m.merchantId})
              </option>
            ))}
          </select>
          <select
            value={eventFilter}
            onChange={(e) =>
              setEventFilter(e.target.value as 'ALL' | MerchantAuditEventType)
            }
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-800"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'ALL' ? 'All Event Types' : t}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Inbox className="h-9 w-9 text-navy-300" />
            <p className="mt-2 text-sm font-semibold text-navy-900">
              No audit entries match your filters
            </p>
          </div>
        ) : (
          <div className="divide-y divide-surface-200">
            {logs.map((log) => (
              <div
                key={log.eventId}
                className="flex flex-col justify-between gap-2 p-4 text-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-navy-900">
                      {log.eventId}
                    </span>
                    <span className="rounded bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary-700">
                      {log.eventType}
                    </span>
                    <span className="font-semibold text-navy-800">
                      {log.merchantName} ({log.merchantId})
                    </span>
                  </div>
                  <p className="text-navy-700">{log.description}</p>
                  {(log.previousValue || log.newValue) && (
                    <p className="font-mono text-[11px] text-navy-500">
                      {log.previousValue ? `${log.previousValue} → ` : ''}
                      {log.newValue ?? ''}
                    </p>
                  )}
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-medium text-navy-700">{log.actor}</p>
                  <p className="font-mono text-[11px] text-navy-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
