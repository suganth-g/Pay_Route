import { useRef, useState } from 'react'
import { Play, RotateCcw, XCircle } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import {
  DeliveryStatusBadge,
  HttpStatusBadge,
} from '../../components/developer/DeveloperBadges'
import type { WebhookDelivery } from '../../types/developer'
import { getWebhookEvents } from '../../services/webhookEventService'
import { getWebhookEndpoints } from '../../services/webhookService'
import {
  cancelWebhookDelivery,
  getWebhookDeliveries,
  retryWebhookDelivery,
  simulateWebhookDelivery,
} from '../../services/webhookDeliveryService'

export default function WebhookDeliveries() {
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>(() =>
    getWebhookDeliveries()
  )
  const events = getWebhookEvents()
  const endpoints = getWebhookEndpoints()
  const [eventId, setEventId] = useState(events[0]?.id ?? '')
  const [endpointId, setEndpointId] = useState(endpoints[0]?.id ?? '')
  const [outcome, setOutcome] = useState<'Success' | 'Failed' | 'Timeout'>('Success')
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

  const handleSimulate = () => {
    const res = simulateWebhookDelivery({ eventId, endpointId, outcome })
    if (!res.success) {
      addToast(res.error ?? 'Simulation failed.', 'warning')
      return
    }
    setDeliveries(getWebhookDeliveries())
    addToast(`Delivery simulated: ${res.delivery?.status}.`, outcome === 'Success' ? 'success' : 'warning')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Webhook Delivery Simulator & Retry Queue"
        description="Trigger simulated deliveries, test exponential backoff retries, handle exhaustion, and cancel queued deliveries."
      />

      <DeveloperSubNav />

      <Card>
        <h2 className="mb-4 text-sm font-semibold text-navy-900">
          Trigger Simulated Delivery
        </h2>
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Event</span>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.type} ({ev.id})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Endpoint</span>
            <select
              value={endpointId}
              onChange={(e) => setEndpointId(e.target.value)}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            >
              {endpoints.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.id} · {ep.status}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Simulated Response</span>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as 'Success' | 'Failed' | 'Timeout')}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            >
              <option value="Success">200 OK (Success)</option>
              <option value="Failed">500/503 (Failure)</option>
              <option value="Timeout">504 (Timeout)</option>
            </select>
          </label>
          <button
            type="button"
            onClick={handleSimulate}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <Play className="h-4 w-4" />
            Simulate Delivery
          </button>
        </div>
      </Card>

      <div className="space-y-4">
        {deliveries.map((del) => (
          <Card key={del.id} padding="sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-navy-900">{del.id}</span>
                  <DeliveryStatusBadge status={del.status} />
                  <HttpStatusBadge status={del.lastResponseStatus} />
                </div>
                <p className="mt-1 font-mono text-xs font-semibold text-primary-700">
                  {del.eventType} → {del.endpointUrl}
                </p>
                <p className="text-[11px] text-navy-500">
                  Attempts: {del.attempts.length}/{del.maxAttempts} · {del.lastResponseMessage}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {(del.status === 'Retrying' || del.status === 'Failed' || del.status === 'Queued') && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const res = retryWebhookDelivery(del.id, 'Success', true)
                        if (res.success) {
                          setDeliveries(getWebhookDeliveries())
                          addToast(`${del.id} delivered on retry.`, 'success')
                        } else {
                          addToast(res.error ?? 'Retry failed.', 'warning')
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-success-600 px-3 py-1.5 font-semibold text-white hover:bg-success-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry (Success)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = retryWebhookDelivery(del.id, 'Failed', true)
                        if (res.success) {
                          setDeliveries(getWebhookDeliveries())
                          addToast(`${del.id} retry recorded: ${res.delivery?.status}.`, 'warning')
                        }
                      }}
                      className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-1.5 font-semibold text-warning-700"
                    >
                      Retry (Fail)
                    </button>
                  </>
                )}
                {(del.status === 'Queued' || del.status === 'Pending' || del.status === 'Retrying') && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = cancelWebhookDelivery(del.id)
                      if (res.success) {
                        setDeliveries(getWebhookDeliveries())
                        addToast(`Cancelled ${del.id}.`, 'info')
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-100 px-3 py-1.5 font-semibold text-navy-700"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {del.attempts.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t border-surface-200 pt-3 text-[11px]">
                {del.attempts.map((a) => (
                  <div
                    key={`${del.id}-att-${a.attemptNumber}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-100/70 px-3 py-1.5"
                  >
                    <span className="font-semibold text-navy-800">
                      Attempt #{a.attemptNumber} · {a.status} (backoff: {a.backoffDelaySec}s)
                    </span>
                    <span className="flex items-center gap-2 text-navy-600">
                      <HttpStatusBadge status={a.httpStatus} />
                      {a.durationMs}ms · {a.responseMessage}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
