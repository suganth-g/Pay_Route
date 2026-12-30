import { useRef, useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import type { RateLimitConfiguration } from '../../types/developer'
import {
  getRateLimits,
  resetRateLimitUsage,
  updateRateLimit,
} from '../../services/rateLimitSimulationService'

export default function RateLimits() {
  const [limits, setLimits] = useState<RateLimitConfiguration[]>(() => getRateLimits())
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

  const updateField = (id: string, field: 'limit' | 'windowMinutes', value: number) => {
    setLimits((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Rate Limiting Simulator"
        description="Configure simulated request quotas, monitor usage percentages, and reset counters (no server-side rate limiting)."
      />

      <DeveloperSubNav />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {limits.map((r) => {
          const pct = Math.min(100, Math.round((r.currentUsage / Math.max(1, r.limit)) * 100))
          const remaining = Math.max(0, r.limit - r.currentUsage)
          const exceeded = r.currentUsage >= r.limit
          return (
            <Card key={r.id} className="space-y-4">
              <div>
                <span className="rounded-md bg-surface-200 px-2 py-0.5 text-[10px] font-bold uppercase text-navy-600">
                  {r.scope}
                </span>
                <h2 className="mt-1.5 text-sm font-bold text-navy-900">{r.name}</h2>
                <p className="text-xs text-navy-500">{r.targetLabel}</p>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-navy-600">Usage</span>
                  <span className={`font-bold ${exceeded ? 'text-danger-600' : pct >= 80 ? 'text-warning-700' : 'text-navy-900'}`}>
                    {r.currentUsage} / {r.limit} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-200">
                  <div
                    className={`h-full transition-all ${exceeded ? 'bg-danger-500' : pct >= 80 ? 'bg-warning-500' : 'bg-primary-600'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-navy-500">
                  Remaining: <strong>{remaining}</strong> · Window: {r.windowMinutes}m
                  {exceeded && (
                    <span className="ml-2 font-semibold text-danger-600">HTTP 429 active</span>
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Limit</span>
                  <input
                    type="number"
                    min={1}
                    value={r.limit}
                    onChange={(e) => updateField(r.id, 'limit', Number(e.target.value))}
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Window (m)</span>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={r.windowMinutes}
                    onChange={(e) => updateField(r.id, 'windowMinutes', Number(e.target.value))}
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const res = updateRateLimit(r.id, { limit: r.limit, windowMinutes: r.windowMinutes })
                    if (!res.success) {
                      addToast(res.error ?? 'Invalid limit.', 'warning')
                      return
                    }
                    setLimits(getRateLimits())
                    addToast(`Saved "${r.name}".`, 'success')
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 font-semibold text-white hover:bg-primary-700"
                >
                  <Save className="h-3.5 w-3.5" /> Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetRateLimitUsage(r.id)
                    setLimits(getRateLimits())
                    addToast(`Reset usage for "${r.name}".`, 'info')
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 font-semibold text-navy-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </Card>
          )
        })}
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
