import { useMemo, useState } from 'react'
import { CheckCircle2, Cpu, Save } from 'lucide-react'
import type { RoutingEngineSettings, RoutingStrategy } from '../types'
import { getGateways } from '../services/gatewayService'
import { scoreGatewaySmart } from '../services/routingEngine'
import {
  getRoutingEngineSettings,
  saveRoutingEngineSettings,
} from '../services/routingHistoryService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import RoutingSubNav from '../components/routing/RoutingSubNav'
import {
  CircuitBreakerBadge,
  GatewayStatusBadge,
} from '../components/gateways/GatewayStatusBadge'

const ENGINE_STRATEGIES: RoutingStrategy[] = [
  'Best Performance',
  'Lowest Cost',
  'Highest Success Rate',
  'Priority Based',
  'Weighted Distribution',
  'Rule Based',
]

export default function RoutingEngineConfig() {
  const [settings, setSettings] = useState<RoutingEngineSettings>(() =>
    getRoutingEngineSettings()
  )
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const gateways = useMemo(() => getGateways(), [])

  const rankedGateways = useMemo(() => {
    return gateways
      .map((gw) => ({
        gw,
        score: scoreGatewaySmart(gw, settings),
      }))
      .sort((a, b) => b.score - a.score)
  }, [gateways, settings])

  const weightTotal =
    settings.performanceWeights.successRate +
    settings.performanceWeights.latency +
    settings.performanceWeights.cost +
    settings.performanceWeights.availability

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaved(false)
    const res = saveRoutingEngineSettings(settings)
    if (!res.success) {
      setError(res.error ?? 'Invalid routing engine settings.')
      return
    }
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Intelligent Payment Routing Engine"
        description="Configure global strategy defaults, multi-factor gateway scoring weights, and duplicate transaction protection."
      />

      <RoutingSubNav />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="p-6 xl:col-span-5">
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="flex items-center gap-2 border-b border-surface-200 pb-3">
              <Cpu className="h-4 w-4 text-primary-600" />
              <h2 className="text-sm font-semibold text-navy-900">
                Engine Strategy & Scoring Weights
              </h2>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-danger-200 bg-danger-50 p-3 font-medium text-danger-700"
              >
                {error}
              </div>
            )}
            {saved && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-success-200 bg-success-50 p-3 font-medium text-success-800"
              >
                <CheckCircle2 className="h-4 w-4 text-success-600" />
                Routing engine configuration saved to localStorage.
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-medium text-navy-700">
                Default Global Strategy
              </label>
              <select
                value={settings.defaultStrategy}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    defaultStrategy: e.target.value as RoutingStrategy,
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              >
                {ENGINE_STRATEGIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3 rounded-xl border border-surface-200 bg-surface-50 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-navy-800">
                  Best-Performance Scoring Weights
                </span>
                <span
                  className={`font-mono font-bold ${
                    weightTotal === 100 ? 'text-success-700' : 'text-danger-600'
                  }`}
                >
                  Total: {weightTotal}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['successRate', 'Success Rate (%)'],
                    ['latency', 'Latency (%)'],
                    ['cost', 'Processing Cost (%)'],
                    ['availability', 'Availability (%)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-navy-600">{label}</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={settings.performanceWeights[key]}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          performanceWeights: {
                            ...settings.performanceWeights,
                            [key]: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full rounded-lg border border-surface-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 font-medium text-navy-800">
              <input
                type="checkbox"
                checked={settings.enableDuplicateProtection}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    enableDuplicateProtection: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-surface-300"
              />
              Enable Duplicate Transaction Protection (Reference Idempotency)
            </label>

            <label className="flex items-center gap-2 font-medium text-navy-800">
              <input
                type="checkbox"
                checked={settings.enableRuleEvaluation}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    enableRuleEvaluation: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-surface-300"
              />
              Evaluate Custom Routing Rules Before Strategy Selection
            </label>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2.5 font-semibold text-white hover:bg-primary-700"
            >
              <Save className="h-4 w-4" />
              Save Engine Settings
            </button>
          </form>
        </Card>

        {/* Deterministic Gateway Ranking Preview */}
        <Card className="p-6 xl:col-span-7">
          <h2 className="mb-1 text-sm font-semibold text-navy-900">
            Live Deterministic Gateway Score Ranking
          </h2>
          <p className="mb-4 text-xs text-navy-500">
            Calculated dynamically from current gateway telemetry and the scoring weights on the left.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-surface-300 bg-surface-100 font-semibold text-navy-600">
                  <th className="px-3 py-2.5">Rank</th>
                  <th className="px-3 py-2.5">Gateway</th>
                  <th className="px-3 py-2.5">Status / Circuit</th>
                  <th className="px-3 py-2.5">Success / Latency / Fee</th>
                  <th className="px-3 py-2.5 text-right">Engine Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-200">
                {rankedGateways.map(({ gw, score }, idx) => (
                  <tr key={gw.id} className="hover:bg-surface-100">
                    <td className="px-3 py-2.5 font-mono font-bold text-navy-700">
                      #{idx + 1}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-navy-900">{gw.name}</p>
                      <p className="text-[11px] text-navy-500">{gw.provider}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col items-start gap-1">
                        <GatewayStatusBadge status={gw.status} />
                        <CircuitBreakerBadge state={gw.circuitBreaker} />
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-navy-700">
                      {gw.successRate}% · {gw.avgLatencyMs}ms · {gw.feePercent}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-sm font-bold text-primary-700">
                      {score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
