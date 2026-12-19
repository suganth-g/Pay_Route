import { useMemo, useState } from 'react'
import { CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react'
import type { FailoverConfig } from '../types'
import { getGateways } from '../services/gatewayService'
import {
  getFailoverConfig,
  getFailoverEvents,
  saveFailoverConfig,
  simulateGatewayRecovery,
} from '../services/failoverEngine'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import { CircuitBreakerBadge } from '../components/gateways/GatewayStatusBadge'
import RoutingSubNav from '../components/routing/RoutingSubNav'

export default function FailoverManagement() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [config, setConfig] = useState<FailoverConfig>(() => getFailoverConfig())
  const [savedNotice, setSavedNotice] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const gateways = useMemo(() => {
    void refreshTick
    return getGateways()
  }, [refreshTick])

  const events = useMemo(() => {
    void refreshTick
    return getFailoverEvents()
  }, [refreshTick])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (config.primaryGatewayId === config.backupGatewayId) {
      setFormError('Primary Gateway and Backup Gateway must be different.')
      return
    }
    if (config.maxRetries < 0 || config.retryDelayMs < 100 || config.circuitBreakerFailureThreshold < 1) {
      setFormError('Enter valid positive retry and circuit breaker thresholds.')
      return
    }
    setFormError(null)
    saveFailoverConfig(config)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2500)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Failover & Retry Management"
        description="Configure primary/backup gateways, retry policies, exponential backoff, and circuit breaker recovery."
      />

      <RoutingSubNav />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Failover Config Form */}
        <Card className="p-6 xl:col-span-5">
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <h2 className="border-b border-surface-200 pb-2 text-sm font-semibold text-navy-900">
              Failover & Circuit Breaker Policy
            </h2>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-danger-200 bg-danger-50 p-2.5 text-danger-700"
              >
                {formError}
              </div>
            )}

            {savedNotice && (
              <div className="flex items-center gap-2 rounded-lg border border-success-200 bg-success-50 p-2.5 text-success-700">
                <CheckCircle2 className="h-4 w-4" />
                Failover configuration saved to localStorage.
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Primary Gateway
                </label>
                <select
                  value={config.primaryGatewayId}
                  onChange={(e) =>
                    setConfig({ ...config, primaryGatewayId: e.target.value })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {gateways.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Backup Gateway
                </label>
                <select
                  value={config.backupGatewayId}
                  onChange={(e) =>
                    setConfig({ ...config, backupGatewayId: e.target.value })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {gateways.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Max Retries
                </label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  value={config.maxRetries}
                  onChange={(e) =>
                    setConfig({ ...config, maxRetries: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Retry Delay (ms)
                </label>
                <input
                  type="number"
                  min="100"
                  value={config.retryDelayMs}
                  onChange={(e) =>
                    setConfig({ ...config, retryDelayMs: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  CB Threshold
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={config.circuitBreakerFailureThreshold}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      circuitBreakerFailureThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={config.exponentialBackoff}
                onChange={(e) =>
                  setConfig({ ...config, exponentialBackoff: e.target.checked })
                }
                className="h-4 w-4 rounded border-surface-300"
              />
              <span className="font-medium text-navy-800">
                Enable Exponential Backoff Simulation
              </span>
            </label>

            <button
              type="submit"
              className="w-full rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Save Failover Policy
            </button>
          </form>
        </Card>

        {/* Circuit Breakers & Failover History */}
        <div className="space-y-6 xl:col-span-7">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-navy-900">
              Gateway Circuit Breaker States
            </h2>
            <div className="space-y-2 text-xs">
              {gateways.map((gw) => (
                <div
                  key={gw.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 p-3"
                >
                  <div>
                    <span className="font-semibold text-navy-900">{gw.name}</span>
                    <span className="ml-2 text-navy-500">
                      Consecutive failures: {gw.consecutiveFailures}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CircuitBreakerBadge state={gw.circuitBreaker} />
                    {gw.circuitBreaker !== 'Closed' && (
                      <button
                        type="button"
                        onClick={() => {
                          simulateGatewayRecovery(gw.id)
                          setRefreshTick((t) => t + 1)
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-success-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-success-700"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Simulate Recovery
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-navy-900">
              Failover Event History
            </h2>
            <div className="space-y-2 text-xs">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 p-3"
                >
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
                    <div>
                      <p className="font-semibold text-navy-900">
                        {ev.fromGateway} → {ev.toGateway}
                      </p>
                      <p className="text-navy-600">{ev.reason}</p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-navy-500">
                    Retry #{ev.retryAttempt}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
