import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowRight, RotateCcw, Save, SlidersHorizontal } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import MetricCardComponent from '../components/ui/MetricCardComponent'
import ToastContainer, { type ToastMessage } from '../components/ui/Toast'
import RiskSubNav from '../components/risk/RiskSubNav'
import {
  RiskDecisionBadge,
  RiskLevelBadge,
} from '../components/risk/RiskBadges'
import type { MetricCard } from '../types'
import type { RiskThresholds } from '../types/riskFraud'
import {
  getRiskAssessments,
  getRiskSummaryStats,
} from '../services/riskEngineService'
import {
  getRiskThresholds,
  resetRiskThresholds,
  saveRiskThresholds,
} from '../services/riskRulesService'
import { formatCurrencyFromMinor } from '../utils/currency'

export default function RiskDashboard() {
  const [assessments] = useState(() => getRiskAssessments())
  const [stats] = useState(() => getRiskSummaryStats())
  const [thresholds, setThresholds] = useState<RiskThresholds>(() =>
    getRiskThresholds()
  )
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const metrics: MetricCard[] = [
    {
      id: 'risk-total',
      title: 'Evaluated Transactions',
      value: String(stats.totalAssessments),
      change: `${stats.allowCount} allowed`,
      changeType: 'positive',
      comparisonLabel: 'Simulated assessments',
      icon: 'CreditCard',
    },
    {
      id: 'risk-avg',
      title: 'Average Risk Score',
      value: `${stats.avgRiskScore} / 100`,
      change: stats.avgRiskScore >= 50 ? 'Elevated' : 'Healthy',
      changeType: stats.avgRiskScore >= 50 ? 'negative' : 'positive',
      comparisonLabel: 'Across active ledger',
      icon: 'TrendingUp',
    },
    {
      id: 'risk-block-rate',
      title: 'Blocked Rate',
      value: `${stats.blockRatePercent}%`,
      change: `${stats.blockedCount} blocked`,
      changeType: stats.blockedCount > 0 ? 'negative' : 'neutral',
      comparisonLabel: `${stats.reviewCount} flagged for review`,
      icon: 'XCircle',
    },
    {
      id: 'risk-open-alerts',
      title: 'Open Fraud Alerts',
      value: String(stats.openAlertsCount),
      change: `${stats.confirmedFraudCount} confirmed`,
      changeType: stats.openAlertsCount > 0 ? 'negative' : 'positive',
      comparisonLabel: 'Analyst review queue',
      icon: 'Clock',
    },
  ]

  const handleSaveThresholds = () => {
    const res = saveRiskThresholds(thresholds)
    if (!res.success) {
      addToast(res.error ?? 'Invalid threshold configuration.', 'warning')
      return
    }
    if (res.data) setThresholds(res.data)
    addToast('Risk thresholds saved and applied to live scoring.', 'success')
  }

  const handleResetThresholds = () => {
    const next = resetRiskThresholds()
    setThresholds(next)
    addToast('Risk thresholds reset to defaults.', 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Management & Fraud Detection"
        description="Real-time simulated risk scoring, velocity detection, rule enforcement, and fraud alert telemetry."
      />

      <RiskSubNav />

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCardComponent key={metric.id} metric={metric} />
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-navy-900">
                Risk Score Distribution
              </h2>
              <p className="text-xs text-navy-500">
                Transactions grouped by 0–100 composite risk score
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.scoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#627d98' }}
                />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-navy-900">
              Decision Breakdown
            </h2>
            <p className="text-xs text-navy-500">
              Outcome distribution across Allow, Challenge, Review, and Block
            </p>
          </div>
          <div className="flex h-64 flex-col items-center justify-center gap-4 sm:flex-row">
            <div className="h-52 w-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.decisionBreakdown}
                    dataKey="count"
                    nameKey="decision"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {stats.decisionBreakdown.map((entry) => (
                      <Cell key={entry.decision} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-xs">
              {stats.decisionBreakdown.map((entry) => (
                <div key={entry.decision} className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-sm"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="w-24 font-medium text-navy-700">
                    {entry.decision}
                  </span>
                  <span className="font-semibold text-navy-900">
                    {entry.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Threshold configuration */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary-600" />
            <div>
              <h2 className="text-sm font-semibold text-navy-900">
                Scoring & Velocity Thresholds
              </h2>
              <p className="text-xs text-navy-500">
                Configure decision cutoffs (Challenge &lt; Review &lt; Block) and automated defenses.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetThresholds}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-surface-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleSaveThresholds}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Thresholds
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Challenge Score</span>
            <input
              type="number"
              min={1}
              max={98}
              value={thresholds.challengeScore}
              onChange={(e) =>
                setThresholds((t) => ({
                  ...t,
                  challengeScore: Number(e.target.value),
                }))
              }
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Review Score</span>
            <input
              type="number"
              min={2}
              max={99}
              value={thresholds.reviewScore}
              onChange={(e) =>
                setThresholds((t) => ({
                  ...t,
                  reviewScore: Number(e.target.value),
                }))
              }
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Block Score</span>
            <input
              type="number"
              min={3}
              max={100}
              value={thresholds.blockScore}
              onChange={(e) =>
                setThresholds((t) => ({
                  ...t,
                  blockScore: Number(e.target.value),
                }))
              }
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Max Txns / Hour</span>
            <input
              type="number"
              min={1}
              value={thresholds.maxTxnsPerHour}
              onChange={(e) =>
                setThresholds((t) => ({
                  ...t,
                  maxTxnsPerHour: Number(e.target.value),
                }))
              }
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-6 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-navy-700">
            <input
              type="checkbox"
              checked={thresholds.enableBlocklist}
              onChange={(e) =>
                setThresholds((t) => ({ ...t, enableBlocklist: e.target.checked }))
              }
              className="rounded border-surface-300 text-primary-600"
            />
            Enforce Blocklist
          </label>
          <label className="inline-flex items-center gap-2 font-medium text-navy-700">
            <input
              type="checkbox"
              checked={thresholds.enableAllowlist}
              onChange={(e) =>
                setThresholds((t) => ({ ...t, enableAllowlist: e.target.checked }))
              }
              className="rounded border-surface-300 text-primary-600"
            />
            Enforce Allowlist
          </label>
          <label className="inline-flex items-center gap-2 font-medium text-navy-700">
            <input
              type="checkbox"
              checked={thresholds.enableAutoAlert}
              onChange={(e) =>
                setThresholds((t) => ({ ...t, enableAutoAlert: e.target.checked }))
              }
              className="rounded border-surface-300 text-primary-600"
            />
            Auto-Create Alerts for Review / Block
          </label>
        </div>
      </Card>

      {/* Recent Assessments */}
      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-navy-900">
              Recent Risk Assessments
            </h2>
            <p className="text-xs text-navy-500">
              Latest simulated transaction evaluations
            </p>
          </div>
          <Link
            to="/risk/simulator"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
          >
            Run Simulator
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-4 font-semibold">Reference</th>
                <th className="pb-2.5 pr-4 font-semibold">Merchant</th>
                <th className="pb-2.5 pr-4 font-semibold">Amount</th>
                <th className="pb-2.5 pr-4 font-semibold">Method</th>
                <th className="pb-2.5 pr-4 font-semibold">Score</th>
                <th className="pb-2.5 pr-4 font-semibold">Level</th>
                <th className="pb-2.5 pr-4 font-semibold">Decision</th>
                <th className="pb-2.5 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {assessments.slice(0, 10).map((item) => (
                <tr key={item.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-4 font-mono font-medium text-navy-900">
                    {item.referenceId}
                  </td>
                  <td className="py-3 pr-4 text-navy-700">{item.merchantName}</td>
                  <td className="py-3 pr-4 font-medium text-navy-900">
                    {formatCurrencyFromMinor(item.amountMinor, item.currency)}
                  </td>
                  <td className="py-3 pr-4 text-navy-600">{item.paymentMethod}</td>
                  <td className="py-3 pr-4 font-semibold text-navy-900">
                    {item.riskScore}
                  </td>
                  <td className="py-3 pr-4">
                    <RiskLevelBadge level={item.riskLevel} />
                  </td>
                  <td className="py-3 pr-4">
                    <RiskDecisionBadge decision={item.decision} />
                  </td>
                  <td className="max-w-xs truncate py-3 text-navy-500">
                    {item.explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
