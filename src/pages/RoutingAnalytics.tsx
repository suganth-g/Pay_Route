import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getRoutingHistory } from '../services/routingHistoryService'
import { getMerchants } from '../services/merchantService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import RoutingSubNav from '../components/routing/RoutingSubNav'

const COLORS = ['#4f46e5', '#7c3aed', '#10b981', '#06b6d4', '#f59e0b', '#ef4444']

export default function RoutingAnalytics() {
  const [merchantFilter, setMerchantFilter] = useState('ALL')
  const merchants = useMemo(() => getMerchants(), [])
  const history = useMemo(() => getRoutingHistory(merchantFilter), [merchantFilter])

  const metrics = useMemo(() => {
    const total = history.length
    const success = history.filter((h) => h.finalStatus === 'Payment Successful').length
    const failovers = history.filter((h) => h.retryCount > 0).length
    const avgLatency =
      total > 0
        ? Math.round(history.reduce((s, h) => s + h.responseTimeMs, 0) / total)
        : 0
    return {
      total,
      successRate: total > 0 ? ((success / total) * 100).toFixed(1) : '0.0',
      failoverRate: total > 0 ? ((failovers / total) * 100).toFixed(1) : '0.0',
      avgLatency,
    }
  }, [history])

  const strategyData = useMemo(() => {
    const map = new Map<string, number>()
    for (const h of history) {
      map.set(h.strategyUsed, (map.get(h.strategyUsed) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }))
  }, [history])

  const gatewayShare = useMemo(() => {
    const map = new Map<string, number>()
    for (const h of history) {
      const gw = h.finalGatewayName ?? 'Blocked/None'
      map.set(gw, (map.get(gw) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([gateway, count]) => ({ gateway, count }))
  }, [history])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Advanced Routing Analytics"
          description="Analyze routing strategy distribution, gateway selection share, failover frequency, and response latencies."
        />
        <select
          value={merchantFilter}
          onChange={(e) => setMerchantFilter(e.target.value)}
          className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-medium text-navy-800"
        >
          <option value="ALL">All Merchants</option>
          {merchants.map((m) => (
            <option key={m.merchantId} value={m.merchantId}>
              {m.merchantName} ({m.merchantId})
            </option>
          ))}
        </select>
      </div>

      <RoutingSubNav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-navy-500">Total Routing Decisions</p>
          <p className="mt-1 text-xl font-bold text-navy-900">{metrics.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Routing Success Rate</p>
          <p className="mt-1 text-xl font-bold text-success-700">
            {metrics.successRate}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Failover Trigger Rate</p>
          <p className="mt-1 text-xl font-bold text-warning-700">
            {metrics.failoverRate}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-navy-500">Avg Execution Latency</p>
          <p className="mt-1 font-mono text-xl font-bold text-navy-900">
            {metrics.avgLatency} ms
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Gateway Selection Distribution
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gatewayShare}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="gateway" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Bar dataKey="count" name="Decisions" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Strategy Utilization Breakdown
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={strategyData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                >
                  {strategyData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[idx % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}
