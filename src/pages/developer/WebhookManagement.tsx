import { useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import { EnvironmentBadge } from '../../components/developer/DeveloperBadges'
import type {
  DevEnvironment,
  WebhookEndpoint,
  WebhookEventType,
} from '../../types/developer'
import { WEBHOOK_EVENT_CATALOG } from '../../data/developerMockData'
import { DEMO_MERCHANTS } from '../../data/reconciliationMockData'
import {
  createWebhookEndpoint,
  deleteWebhookEndpoint,
  getWebhookEndpoints,
  toggleWebhookEndpoint,
} from '../../services/webhookService'

export default function WebhookManagement() {
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>(() =>
    getWebhookEndpoints()
  )
  const [url, setUrl] = useState('https://example.com/webhooks/custom')
  const [description, setDescription] = useState('')
  const [merchantId, setMerchantId] = useState<string>(DEMO_MERCHANTS[0].merchantId)
  const [environment, setEnvironment] = useState<DevEnvironment>('test')
  const [maxRetryAttempts, setMaxRetryAttempts] = useState(4)
  const [timeoutMs, setTimeoutMs] = useState(5000)
  const [selectedEvents, setSelectedEvents] = useState<WebhookEventType[]>([
    'payment.success',
    'payment.failed',
  ])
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

  const toggleEvent = (type: WebhookEventType) => {
    setSelectedEvents((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    )
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const merchant = DEMO_MERCHANTS.find((m) => m.merchantId === merchantId)
    const res = createWebhookEndpoint({
      url,
      description,
      merchantId,
      merchantName: merchant?.merchantName ?? merchantId,
      environment,
      subscribedEvents: selectedEvents,
      maxRetryAttempts: Number(maxRetryAttempts),
      retryIntervalSec: 30,
      timeoutMs: Number(timeoutMs),
    })
    if (!res.success) {
      addToast(res.error ?? 'Could not create webhook endpoint.', 'warning')
      return
    }
    setEndpoints(getWebhookEndpoints())
    setDescription('')
    addToast(`Created simulated endpoint ${res.endpoint?.id}.`, 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Webhook Management (Simulated)"
        description="Configure validated example webhook URLs, event subscriptions, retry policies, and timeout simulations."
      />

      <DeveloperSubNav />

      <Card>
        <h2 className="mb-4 text-sm font-semibold text-navy-900">
          Add Webhook Endpoint
        </h2>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-medium text-navy-600">Endpoint URL (Example only)</span>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 font-mono text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Merchant</span>
              <select
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              >
                {DEMO_MERCHANTS.map((m) => (
                  <option key={m.merchantId} value={m.merchantId}>{m.merchantName}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Environment</span>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as DevEnvironment)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              >
                <option value="test">Test Sandbox</option>
                <option value="live_placeholder">Live Placeholder</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Order listener endpoint"
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Max Retry Attempts</span>
              <input
                type="number"
                min={1}
                max={10}
                value={maxRetryAttempts}
                onChange={(e) => setMaxRetryAttempts(Number(e.target.value))}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Timeout Simulation (ms)</span>
              <input
                type="number"
                min={500}
                max={30000}
                value={timeoutMs}
                onChange={(e) => setTimeoutMs(Number(e.target.value))}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              />
            </label>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-navy-700">
              Subscribed Events ({selectedEvents.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {WEBHOOK_EVENT_CATALOG.map((ev) => {
                const active = selectedEvents.includes(ev.type)
                return (
                  <button
                    key={ev.type}
                    type="button"
                    onClick={() => toggleEvent(ev.type)}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] font-medium ${
                      active
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-surface-300 bg-surface-50 text-navy-600'
                    }`}
                  >
                    {ev.type}
                  </button>
                )
              })}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Create Webhook Endpoint
          </button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-4 text-sm font-semibold text-navy-900">
          Configured Endpoints ({endpoints.length})
        </h2>
        <div className="space-y-3">
          {endpoints.map((ep) => (
            <div key={ep.id} className="rounded-xl border border-surface-200 bg-surface-50 p-4 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-navy-900">{ep.url}</span>
                    <EnvironmentBadge env={ep.environment} />
                  </div>
                  <p className="mt-1 text-navy-500">
                    {ep.id} · {ep.merchantName} · Retries: {ep.maxRetryAttempts} · Timeout: {ep.timeoutMs}ms
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleWebhookEndpoint(ep.id)
                      setEndpoints(getWebhookEndpoints())
                      addToast(`Toggled ${ep.id}.`, 'info')
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      ep.status === 'Enabled'
                        ? 'bg-success-50 text-success-700'
                        : 'bg-surface-200 text-navy-600'
                    }`}
                  >
                    {ep.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteWebhookEndpoint(ep.id)
                      setEndpoints(getWebhookEndpoints())
                      addToast(`Deleted ${ep.id}.`, 'info')
                    }}
                    className="rounded p-1.5 text-danger-600 hover:bg-danger-50"
                    aria-label={`Delete ${ep.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1">
                {ep.subscribedEvents.map((ev) => (
                  <span key={ev} className="rounded bg-surface-200 px-2 py-0.5 font-mono text-[10px] text-navy-700">
                    {ev}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
