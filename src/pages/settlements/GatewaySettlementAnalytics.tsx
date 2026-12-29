import { useMemo } from 'react'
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
import { Download } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import SettlementSubNav from '../../components/settlements/SettlementSubNav'
import { getGatewaySettlementAnalytics } from '../../services/settlementService'
import { formatCurrencyFromMinor } from '../../utils/currency'
import { triggerFileDownload } from '../../utils/downloadHelpers'

export default function GatewaySettlementAnalytics() {
  const analytics = useMemo(() => getGatewaySettlementAnalytics(), [])

  const chartData = useMemo(
    () =>
      analytics.map((g) => ({
        gateway: g.gateway,
        gross: Math.round(g.grossAmountMinor / 100),
        net: Math.round(g.netSettlementMinor / 100),
        fees: Math.round((g.gatewayFeesMinor + g.platformFeesMinor) / 100),
      })),
    [analytics]
  )

  const handleExport = () => {
    const header = [
      'Gateway',
      'Records',
      'Gross',
      'Net',
      'Gateway Fees',
      'Platform Fees',
      'Refunds',
      'Outstanding',
      'Success %',
      'Failure %',
      'Avg Delay (h)',
    ]
    const rows = analytics.map((g) => [
      g.gateway,
      g.recordCount,
      (g.grossAmountMinor / 100).toFixed(2),
      (g.netSettlementMinor / 100).toFixed(2),
      (g.gatewayFeesMinor / 100).toFixed(2),
      (g.platformFeesMinor / 100).toFixed(2),
      (g.refundDeductionsMinor / 100).toFixed(2),
      (g.outstandingAmountMinor / 100).toFixed(2),
      g.successRatePercent,
      g.failureRatePercent,
      g.avgDelayHours,
    ])
    triggerFileDownload(
      [header.join(','), ...rows.map((r) => r.join(','))].join('\n'),
      'gateway-settlement-analytics.csv',
      'text/csv;charset=utf-8'
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gateway Settlement Analytics"
        description="Compare gross volume, net settlements, fees, refund deductions, delays, and success rates by gateway."
      />

      <SettlementSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            Gross vs Net Settlement by Gateway
          </h2>
          <p className="mb-4 text-xs text-navy-500">Major units (simulated)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="gateway" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="gross" name="Gross" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="net" name="Net" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            Total Fees by Gateway
          </h2>
          <p className="mb-4 text-xs text-navy-500">Gateway + Platform fees (simulated)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="gateway" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip />
                <Bar dataKey="fees" name="Fees" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-navy-900">
            Comparative Gateway Report
          </h2>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs font-semibold text-navy-700 hover:bg-surface-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-3 font-semibold">Gateway</th>
                <th className="pb-2.5 pr-3 font-semibold">Gross</th>
                <th className="pb-2.5 pr-3 font-semibold">Net Settlement</th>
                <th className="pb-2.5 pr-3 font-semibold">Gateway Fees</th>
                <th className="pb-2.5 pr-3 font-semibold">Refunds</th>
                <th className="pb-2.5 pr-3 font-semibold">Outstanding</th>
                <th className="pb-2.5 pr-3 font-semibold">Success %</th>
                <th className="pb-2.5 pr-3 font-semibold">Failure %</th>
                <th className="pb-2.5 font-semibold">Avg Delay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {analytics.map((g) => (
                <tr key={g.gateway} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-3 font-semibold text-navy-900">{g.gateway}</td>
                  <td className="py-3 pr-3 text-navy-800">
                    {formatCurrencyFromMinor(g.grossAmountMinor, 'INR')}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-success-700">
                    {formatCurrencyFromMinor(g.netSettlementMinor, 'INR')}
                  </td>
                  <td className="py-3 pr-3 text-warning-700">
                    {formatCurrencyFromMinor(g.gatewayFeesMinor, 'INR')}
                  </td>
                  <td className="py-3 pr-3 text-danger-600">
                    {formatCurrencyFromMinor(g.refundDeductionsMinor, 'INR')}
                  </td>
                  <td className="py-3 pr-3 text-navy-700">
                    {formatCurrencyFromMinor(g.outstandingAmountMinor, 'INR')}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-success-700">
                    {g.successRatePercent}%
                  </td>
                  <td className="py-3 pr-3 text-danger-600">{g.failureRatePercent}%</td>
                  <td className="py-3 text-navy-600">{g.avgDelayHours} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
