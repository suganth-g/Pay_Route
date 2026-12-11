import { useMemo } from 'react'
import {
  Area,
  AreaChart,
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
import {
  Activity,
  CheckCircle2,
  Clock,
  Gauge,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import { getSimulationActivitySummary } from '../../services/simulationService'
import Card from '../ui/Card'
import SectionHeader from '../ui/SectionHeader'

const METHOD_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#9333ea', '#627d98']

export default function SimulatedActivitySection() {
  const summary = useMemo(() => getSimulationActivitySummary(), [])

  const kpis = [
    {
      label: 'Total Simulated Payments',
      value: String(summary.totalPayments),
      icon: Activity,
      tone: 'text-primary-600 bg-primary-50',
    },
    {
      label: 'Successful Payments',
      value: String(summary.successfulPayments),
      icon: CheckCircle2,
      tone: 'text-success-600 bg-success-50',
    },
    {
      label: 'Failed / Timeout',
      value: String(summary.failedPayments),
      icon: XCircle,
      tone: 'text-danger-600 bg-danger-50',
    },
    {
      label: 'Pending Payments',
      value: String(summary.pendingPayments),
      icon: Clock,
      tone: 'text-warning-600 bg-warning-50',
    },
    {
      label: 'Success Rate',
      value: `${summary.successRate}%`,
      icon: TrendingUp,
      tone: 'text-success-700 bg-success-50',
    },
    {
      label: 'Avg Processing Duration',
      value: `${summary.avgProcessingDurationMs} ms`,
      icon: Gauge,
      tone: 'text-navy-700 bg-surface-200',
    },
  ]

  return (
    <section className="space-y-5 border-t border-surface-300 pt-6">
      <SectionHeader
        title="Simulated Payment Activity (Phase 4)"
        description="Live metrics and charts computed from simulated transactions stored in localStorage."
        action={
          <span className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
            Simulated Telemetry
          </span>
        }
      />

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-navy-500">{label}</span>
              <span className={`rounded-lg p-1.5 ${tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-xl font-bold text-navy-900">{value}</p>
          </Card>
        ))}
      </div>

      {/* 4 Recharts Visualizations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Payment Volume Chart */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-navy-900">
            Simulated Payment Volume (by Date)
          </h3>
          <p className="mb-4 text-xs text-navy-500">
            Aggregate simulated transaction volume (major currency units)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.volumeByDate}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="volume"
                  name="Volume"
                  stroke="#4f46e5"
                  fill="#eef2ff"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 2. Payment Success vs Failure Chart */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-navy-900">
            Success vs Failure by Gateway
          </h3>
          <p className="mb-4 text-xs text-navy-500">
            Simulated outcome comparison across gateways
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.successVsFailureByGateway}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="gateway" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="success" name="Success" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed" name="Failed / Timeout" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 3. Payment Method Distribution */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-navy-900">
            Payment Method Distribution
          </h3>
          <p className="mb-4 text-xs text-navy-500">
            Share of simulated transactions by payment method
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary.methodDistribution}
                  dataKey="count"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {summary.methodDistribution.map((entry, idx) => (
                    <Cell
                      key={entry.method}
                      fill={METHOD_COLORS[idx % METHOD_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 4. Gateway Transaction Distribution */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-navy-900">
            Gateway Transaction Distribution
          </h3>
          <p className="mb-4 text-xs text-navy-500">
            Total simulated transactions routed per gateway
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.gatewayDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="gateway" tick={{ fontSize: 11, fill: '#627d98' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#627d98' }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Transactions"
                  fill="#6366f1"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </section>
  )
}
