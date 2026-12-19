import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, Zap } from 'lucide-react'
import { getGateways } from '../services/gatewayService'
import {
  getFailoverConfig,
  probeHalfOpenGateway,
  recordGatewayFailureForCircuitBreaker,
  simulateGatewayRecovery,
  transitionCircuitBreaker,
} from '../services/failoverEngine'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import RoutingSubNav from '../components/routing/RoutingSubNav'
import { GatewayStatusBadge } from '../components/gateways/GatewayStatusBadge'

function toCircuitLabel(state: string): 'CLOSED' | 'OPEN' | 'HALF_OPEN' {
  if (state === 'Open') return 'OPEN'
  if (state === 'Half-Open') return 'HALF_OPEN'
  return 'CLOSED'
}

export default function CircuitBreakerManagement() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [feedback, setFeedback] = useState<string | null>(null)

  const gateways = useMemo(() => {
    void refreshTick
    return getGateways()
  }, [refreshTick])

  const failoverCfg = useMemo(() => {
    void refreshTick
    return getFailoverConfig()
  }, [refreshTick])

  const notify = (msg: string) => {
    setFeedback(msg)
    setRefreshTick((t) => t + 1)
    window.setTimeout(() => setFeedback(null), 3000)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Circuit Breaker Management"
        description="Simulate CLOSED, OPEN, and HALF_OPEN circuit breaker transitions, failure thresholds, and controlled recovery probes."
      />

      <RoutingSubNav />

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-primary-200 bg-primary-50 px-4 py-2.5 text-xs font-semibold text-primary-800"
        >
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-navy-500">CLOSED (Healthy)</p>
          <p className="mt-1 text-xl font-bold text-success-700">
            {gateways.filter((g) => g.circuitBreaker === 'Closed').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">HALF_OPEN (Probing)</p>
          <p className="mt-1 text-xl font-bold text-warning-700">
            {gateways.filter((g) => g.circuitBreaker === 'Half-Open').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">OPEN (Blocked)</p>
          <p className="mt-1 text-xl font-bold text-danger-700">
            {gateways.filter((g) => g.circuitBreaker === 'Open').length}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {gateways.map((gw) => {
          const cbLabel = toCircuitLabel(gw.circuitBreaker)
          const badgeClass =
            cbLabel === 'CLOSED'
              ? 'border-success-200 bg-success-50 text-success-700'
              : cbLabel === 'HALF_OPEN'
                ? 'border-warning-200 bg-warning-50 text-warning-700'
                : 'border-danger-200 bg-danger-50 text-danger-700'

          return (
            <Card key={gw.id} className="p-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">{gw.name}</h3>
                  <p className="text-navy-500">
                    {gw.provider} · Failures: {gw.consecutiveFailures} /{' '}
                    {failoverCfg.circuitBreakerFailureThreshold}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <GatewayStatusBadge status={gw.status} />
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${badgeClass}`}
                  >
                    {cbLabel}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-surface-200 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    const next = recordGatewayFailureForCircuitBreaker(
                      gw.id,
                      failoverCfg.circuitBreakerFailureThreshold
                    )
                    notify(
                      `Simulated failure on ${gw.name}. Circuit state: ${toCircuitLabel(next)}.`
                    )
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-danger-200 bg-danger-50 px-3 py-1.5 font-semibold text-danger-700 hover:bg-danger-100"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Trigger Failure
                </button>

                {gw.circuitBreaker !== 'Half-Open' && (
                  <button
                    type="button"
                    onClick={() => {
                      transitionCircuitBreaker(gw.id, 'Half-Open')
                      notify(`${gw.name} moved to HALF_OPEN recovery probe mode.`)
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-warning-200 bg-warning-50 px-3 py-1.5 font-semibold text-warning-800 hover:bg-warning-100"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Move to HALF_OPEN
                  </button>
                )}

                {gw.circuitBreaker === 'Half-Open' && (
                  <button
                    type="button"
                    onClick={() => {
                      probeHalfOpenGateway(gw.id, true)
                      notify(`${gw.name} probe succeeded — circuit CLOSED.`)
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-success-600 px-3 py-1.5 font-semibold text-white hover:bg-success-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Probe Pass → CLOSED
                  </button>
                )}

                {gw.circuitBreaker !== 'Closed' && (
                  <button
                    type="button"
                    onClick={() => {
                      simulateGatewayRecovery(gw.id)
                      notify(`${gw.name} circuit reset to CLOSED.`)
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 font-semibold text-navy-700 hover:bg-surface-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Recover → CLOSED
                  </button>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
