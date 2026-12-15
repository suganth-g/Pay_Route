import { useMemo, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getGateways } from '../services/gatewayService'
import {
  getHealthEvents,
  runSimulatedHealthCheck,
} from '../services/healthMonitoringService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import {
  CircuitBreakerBadge,
  GatewayStatusBadge,
} from '../components/gateways/GatewayStatusBadge'

export default function GatewayHealth() {
  const [refreshTick, setRefreshTick] = useState(0)

  const gateways = useMemo(() => {
    void refreshTick
    return getGateways()
  }, [refreshTick])

  const events = useMemo(() => {
    void refreshTick
    return getHealthEvents()
  }, [refreshTick])

  const handleRunHealthCheck = () => {
    runSimulatedHealthCheck()
    setRefreshTick((t) => t + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Gateway Health Monitoring"
          description="Simulated gateway availability, latency, P95 response time, error rate, and health score telemetry."
        />
        <button
          type="button"
          onClick={handleRunHealthCheck}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Run Simulated Health Check
        </button>
      </div>

      {/* Health Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {gateways.map((gw) => (
          <Card key={gw.id} className="p-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-navy-900">{gw.name}</h3>
                <p className="text-[11px] text-navy-500">{gw.provider}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <GatewayStatusBadge status={gw.status} />
                <CircuitBreakerBadge state={gw.circuitBreaker} />
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-surface-200 pt-3">
              <div>
                <dt className="text-navy-500">Health Score</dt>
                <dd className="mt-0.5 font-bold text-navy-900">{gw.healthScore}/100</dd>
              </div>
              <div>
                <dt className="text-navy-500">Success Rate</dt>
                <dd className="mt-0.5 font-bold text-success-700">{gw.successRate}%</dd>
              </div>
              <div>
                <dt className="text-navy-500">Availability</dt>
                <dd className="mt-0.5 font-bold text-navy-900">
                  {gw.availabilityPercent}%
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Avg Latency</dt>
                <dd className="mt-0.5 font-mono font-semibold text-navy-800">
                  {gw.avgLatencyMs} ms
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">P95 Latency</dt>
                <dd className="mt-0.5 font-mono font-semibold text-navy-800">
                  {gw.p95LatencyMs} ms
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Error Rate</dt>
                <dd className="mt-0.5 font-semibold text-danger-600">
                  {gw.errorRatePercent}%
                </dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-navy-900">
            Simulated Latency Comparison (Avg vs P95 ms)
          </h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gateways}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="provider" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="avgLatencyMs" name="Avg Latency (ms)" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="p95LatencyMs" name="P95 Latency (ms)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-navy-900">
            Simulated Health Event History
          </h3>
          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
            {events.slice(0, 10).map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 p-2.5"
              >
                <div className="flex items-start gap-2">
                  <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary-600" />
                  <div>
                    <p className="font-semibold text-navy-900">{ev.gatewayName}</p>
                    <p className="text-navy-600">{ev.note}</p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-navy-500">
                  {ev.latencyMs} ms
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
