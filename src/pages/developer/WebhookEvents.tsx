import { useMemo, useRef, useState } from 'react'
import { Eye, Plus, Search, X } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import { DeliveryStatusBadge } from '../../components/developer/DeveloperBadges'
import type {
  WebhookEvent,
  WebhookEventCategory,
  WebhookEventType,
} from '../../types/developer'
import { WEBHOOK_EVENT_CATALOG } from '../../data/developerMockData'
import { DEMO_MERCHANTS } from '../../data/reconciliationMockData'
import {
  generateWebhookEvent,
  getWebhookEvents,
} from '../../services/webhookEventService'

export default function WebhookEvents() {
  const [events, setEvents] = useState<WebhookEvent[]>(() => getWebhookEvents())
  const [categoryFilter, setCategoryFilter] = useState<WebhookEventCategory | 'ALL'>('ALL')
  const [search, setSearch] = useState('')
  const [newType, setNewType] = useState<WebhookEventType>('payment.success')
  const [newMerchantId, setNewMerchantId] = useState<string>(DEMO_MERCHANTS[0].merchantId)
  const [active, setActive] = useState<WebhookEvent | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastSeqRef = useRef(0)

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    toastSeqRef.current += 1
    const id = toastSeqRef.current
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const filtered = useMemo(
    () => getWebhookEvents({ category: categoryFilter, search }),
    [events, categoryFilter, search] // eslint-disable-line react-hooks/exhaustive-deps
  )

  const handleGenerate = () => {
    const merchant = DEMO_MERCHANTS.find((m) => m.merchantId === newMerchantId)
    const ev = generateWebhookEvent({
      type: newType,
      merchantId: newMerchantId,
      merchantName: merchant?.merchantName ?? newMerchantId,
      source: 'simulator',
    })
    setEvents(getWebhookEvents())
    addToast(`Generated simulated event ${ev.id} (${ev.type}).`, 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Webhook Events"
        description="Inspect simulated events across Payment, Merchant, Gateway, Reconciliation, Settlement, and Risk domains."
      />

      <DeveloperSubNav />

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[240px] flex-1 space-y-1 text-xs">
            <span className="font-medium text-navy-600">Event Type</span>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as WebhookEventType)}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 font-mono text-xs"
            >
              {WEBHOOK_EVENT_CATALOG.map((item) => (
                <option key={item.type} value={item.type}>
                  [{item.category}] {item.type}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Merchant</span>
            <select
              value={newMerchantId}
              onChange={(e) => setNewMerchantId(e.target.value)}
              className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            >
              {DEMO_MERCHANTS.map((m) => (
                <option key={m.merchantId} value={m.merchantId}>{m.merchantName}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Generate Event
          </button>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event ID, type, merchant, record ID..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as WebhookEventCategory | 'ALL')}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
          >
            {(['ALL', 'Payment', 'Merchant', 'Gateway', 'Reconciliation', 'Settlement', 'Risk'] as const).map((c) => (
              <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-3 font-semibold">Event ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Type</th>
                <th className="pb-2.5 pr-3 font-semibold">Category</th>
                <th className="pb-2.5 pr-3 font-semibold">Merchant</th>
                <th className="pb-2.5 pr-3 font-semibold">Related ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {filtered.map((ev) => (
                <tr key={ev.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-3 font-mono text-navy-900">{ev.id}</td>
                  <td className="py-3 pr-3 font-mono font-semibold text-primary-700">{ev.type}</td>
                  <td className="py-3 pr-3 text-navy-700">{ev.category}</td>
                  <td className="py-3 pr-3 text-navy-600">{ev.merchantName}</td>
                  <td className="py-3 pr-3 font-mono text-navy-600">{ev.relatedRecordId}</td>
                  <td className="py-3 pr-3"><DeliveryStatusBadge status={ev.deliveryStatus} /></td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => setActive(ev)}
                      className="inline-flex items-center gap-1 rounded-md border border-surface-300 bg-surface-50 px-2 py-1 text-[11px] font-semibold text-navy-700"
                    >
                      <Eye className="h-3 w-3" />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {active && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-900/25 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-surface-300 bg-surface-50 p-6 shadow-modal">
            <div className="flex items-start justify-between border-b border-surface-200 pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-primary-600">{active.id}</p>
                <h2 className="font-mono text-sm font-bold text-navy-900">{active.type}</h2>
              </div>
              <button type="button" onClick={() => setActive(null)} aria-label="Close drawer">
                <X className="h-5 w-5 text-navy-400" />
              </button>
            </div>
            <pre className="mt-4 overflow-auto rounded-xl bg-navy-900 p-4 font-mono text-[11px] text-success-100">
              {JSON.stringify(active.payload, null, 2)}
            </pre>
          </div>
        </div>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
