import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowRight } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import MetricCardComponent from '../../components/ui/MetricCardComponent'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import {
  DeliveryStatusBadge,
  HttpMethodBadge,
  HttpStatusBadge,
} from '../../components/developer/DeveloperBadges'
import type { MetricCard } from '../../types'
import type { DevEnvironment } from '../../types/developer'
import { getApiKeys } from '../../services/developerApiKeyService'
import { getApiLogs } from '../../services/apiLogService'
import { getWebhookEvents } from '../../services/webhookEventService'
import { getWebhookDeliveries } from '../../services/webhookDeliveryService'
import { getRateLimits } from '../../services/rateLimitSimulationService'

export default function DeveloperDashboard() {
  const [envFilter, setEnvFilter] = useState<DevEnvironment | 'ALL'>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const logs = useMemo(
    () =>
      getApiLogs({
        environment: envFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    [envFilter, dateFrom, dateTo]
  )
  const keys = useMemo(
    () => getApiKeys({ environment: envFilter }),
    [envFilter]
  )
  const events = useMemo(() => getWebhookEvents(), [])
  const deliveries = useMemo(() => getWebhookDeliveries(), [])
  const rateLimits = useMemo(() => getRateLimits(), [])

  const successLogs = logs.filter((l) => l.status >= 200 && l.status < 300).length
  const failedLogs = logs.filter((l) => l.status >= 400).length
  const avgDuration =
    logs.length > 0
      ? Math.round(logs.reduce((s, l) => s + l.durationMs, 0) / logs.length)
      : 0
  const deliveredCount = deliveries.filter((d) => d.status === 'Delivered').length
  const failedDeliveries = deliveries.filter((d) => d.status === 'Failed').length
  const activeKeys = keys.filter((k) => k.status === 'Active').length
  const totalQuota = rateLimits.reduce((s, r) => s + r.limit, 0)
  const totalUsed = rateLimits.reduce((s, r) => s + r.currentUsage, 0)
  const usagePct =
    totalQuota > 0 ? Number(((totalUsed / totalQuota) * 100).toFixed(1)) : 0

  const metrics: MetricCard[] = [
    {
      id: 'dev-req',
      title: 'API Requests (Simulated)',
      value: String(logs.length),
      change: `${successLogs} succeeded`,
      changeType: 'positive',
      comparisonLabel: `${failedLogs} failed`,
      icon: 'CreditCard',
    },
    {
      id: 'dev-lat',
      title: 'Avg Response Time',
      value: `${avgDuration} ms`,
      change: `${usagePct}% quota used`,
      changeType: usagePct >= 80 ? 'negative' : 'neutral',
      comparisonLabel: 'Local simulation latency',
      icon: 'Clock',
    },
    {
      id: 'dev-wh',
      title: 'Webhook Deliveries',
      value: String(deliveries.length),
      change: `${deliveredCount} delivered`,
      changeType: 'positive',
      comparisonLabel: `${failedDeliveries} failed`,
      icon: 'TrendingUp',
    },
    {
      id: 'dev-keys',
      title: 'Active API Keys',
      value: String(activeKeys),
      change: `${keys.length} total keys`,
      changeType: 'neutral',
      comparisonLabel: 'Masked simulated keys',
      icon: 'CheckCircle2',
    },
  ]

  const endpointUsage = useMemo(() => {
    const map = new Map<string, number>()
    for (const l of logs) {
      map.set(l.endpoint, (map.get(l.endpoint) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([endpoint, count]) => ({
      endpoint: endpoint.replace('/api/v1', ''),
      count,
    }))
  }, [logs])

  const trendData = useMemo(() => {
    const map = new Map<string, { date: string; success: number; failed: number }>()
    for (const l of logs) {
      const day = l.timestamp.slice(5, 10)
      const prev = map.get(day) ?? { date: day, success: 0, failed: 0 }
      if (l.status >= 400) prev.failed += 1
      else prev.success += 1
      map.set(day, prev)
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
  }, [logs])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer Portal & Webhook Hub"
        description="Frontend simulation workspace for API keys, local endpoint exploration, webhooks, rate limits, and developer docs."
      />

      <DeveloperSubNav />

      <div className="rounded-xl border border-primary-200 bg-primary-50/70 px-4 py-2.5 text-xs text-primary-800">
        <strong>Simulation notice:</strong> All API keys, endpoints, webhook deliveries, signatures, and rate limits run locally in your browser. No real credentials or external requests are made.
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Environment</span>
            <select
              value={envFilter}
              onChange={(e) => setEnvFilter(e.target.value as DevEnvironment | 'ALL')}
              className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs"
            >
              <option value="ALL">All Environments</option>
              <option value="test">Test Sandbox</option>
              <option value="live_placeholder">Live Placeholder</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Date From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Date To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-1.5 text-xs"
            />
          </label>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <MetricCardComponent key={m.id} metric={m} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            API Success vs Failure Trend
          </h2>
          <p className="mb-4 text-xs text-navy-500">Daily simulated request outcomes</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="success" name="2xx Success" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="failed" name="4xx/5xx Failed" stroke="#ef4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            API Usage by Endpoint
          </h2>
          <p className="mb-4 text-xs text-navy-500">Count of simulated requests</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={endpointUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="endpoint" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip />
                <Bar dataKey="count" name="Requests" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-navy-900">Recent API Requests</h2>
            <Link to="/developer/api-logs" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2 text-xs">
            {logs.slice(0, 5).map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <HttpMethodBadge method={l.method} />
                  <span className="truncate font-mono text-navy-800">{l.endpoint}</span>
                </div>
                <div className="flex items-center gap-2">
                  <HttpStatusBadge status={l.status} />
                  <span className="text-navy-500">{l.durationMs}ms</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-navy-900">Recent Webhook Events</h2>
            <Link to="/developer/webhook-events" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2 text-xs">
            {events.slice(0, 5).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-mono font-semibold text-navy-900">{ev.type}</p>
                  <p className="text-[11px] text-navy-500">{ev.merchantName} · {ev.relatedRecordId}</p>
                </div>
                <DeliveryStatusBadge status={ev.deliveryStatus} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
