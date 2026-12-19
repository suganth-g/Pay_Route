import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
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
import { scoreGatewaySmart } from '../services/routingEngine'
import { runSimulatedHealthCheck } from '../services/healthMonitoringService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import RoutingSubNav from '../components/routing/RoutingSubNav'
import {
  CircuitBreakerBadge,
  GatewayStatusBadge,
} from '../components/gateways/GatewayStatusBadge'

export default function GatewayPerformanceIntelligence() {
  const [refreshTick, setRefreshTick] = useState(0)

  const gateways = useMemo(() => {
    void refreshTick
    return getGateways()
  }, [refreshTick])

  const enriched = useMemo(
    () =>
      gateways.map((gw) => ({
        ...gw,
        performanceScore: scoreGatewaySmart(gw),
      })),
    [gateways]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Gateway Performance Intelligence"
          description="Evaluate simulated gateway performance scores, latency percentiles, fee efficiency, and availability."
        />
        <button
          type="button"
          onClick={() => {
            runSimulatedHealthCheck()
            setRefreshTick((t) => t + 1)
          }}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Performance Probe
        </button>
      </div>

      <RoutingSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Performance Score & Success Rate (%)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enriched}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="provider" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="performanceScore" name="Routing Score" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="successRate" name="Success (%)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Response Latency (Avg vs P95 ms)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enriched}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="provider" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="avgLatencyMs" name="Avg Latency (ms)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="p95LatencyMs" name="P95 Latency (ms)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-surface-300 bg-surface-100 font-semibold text-navy-600">
                <th className="px-4 py-3">Gateway</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Routing Score</th>
                <th className="px-4 py-3">Success / Error</th>
                <th className="px-4 py-3">Avg / P95 Latency</th>
                <th className="px-4 py-3">Fee %</th>
                <th className="px-4 py-3">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {enriched.map((gw) => (
                <tr key={gw.id} className="hover:bg-surface-100">
                  <td className="px-4 py-3 font-semibold text-navy-900">
                    {gw.name}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <GatewayStatusBadge status={gw.status} />
                      <CircuitBreakerBadge state={gw.circuitBreaker} />
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-primary-700">
                    {gw.performanceScore}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-success-700">
                      {gw.successRate}%
                    </span>{' '}
                    / <span className="text-danger-600">{gw.errorRatePercent}%</span>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {gw.avgLatencyMs} ms / {gw.p95LatencyMs} ms
                  </td>
                  <td className="px-4 py-3 font-mono">{gw.feePercent}%</td>
                  <td className="px-4 py-3 font-semibold">
                    {gw.availabilityPercent}%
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
