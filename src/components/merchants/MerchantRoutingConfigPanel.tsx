import { useMemo, useState } from 'react'
import { CheckCircle2, Save } from 'lucide-react'
import type { CurrencyCode, MerchantRoutingConfig, RoutingStrategy } from '../../types'
import { getGateways } from '../../services/gatewayService'
import {
  getMerchantConfiguration,
  saveMerchantRoutingConfig,
} from '../../services/merchantConfigurationService'

interface MerchantRoutingConfigPanelProps {
  merchantId: string
  onSaved?: () => void
}

const STRATEGIES: RoutingStrategy[] = [
  'Smart',
  'Weighted',
  'Priority',
  'Cost-Based',
  'Latency-Based',
  'Failover',
]

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']

export default function MerchantRoutingConfigPanel({
  merchantId,
  onSaved,
}: MerchantRoutingConfigPanelProps) {
  const gateways = useMemo(() => getGateways(), [])
  const [config, setConfig] = useState<MerchantRoutingConfig>(
    () => getMerchantConfiguration(merchantId).routing
  )
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const toggleGateway = (gwId: string) => {
    setConfig((prev) => {
      const exists = prev.assignedGatewayIds.includes(gwId)
      return {
        ...prev,
        assignedGatewayIds: exists
          ? prev.assignedGatewayIds.filter((id) => id !== gwId)
          : [...prev.assignedGatewayIds, gwId],
      }
    })
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaved(false)
    const res = saveMerchantRoutingConfig(merchantId, config)
    if (!res.success) {
      setError(res.error ?? 'Invalid routing configuration.')
      return
    }
    setSaved(true)
    onSaved?.()
    window.setTimeout(() => setSaved(false), 2500)
  }

  return (
    <form onSubmit={handleSave} className="space-y-5 text-xs">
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
          Merchant routing policy saved and integrated with Phase 5 Routing Engine.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Default Routing Strategy
          </label>
          <select
            value={config.defaultStrategy}
            onChange={(e) =>
              setConfig({
                ...config,
                defaultStrategy: e.target.value as RoutingStrategy,
              })
            }
            className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
          >
            {STRATEGIES.map((s) => (
              <option key={s} value={s}>
                {s}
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

        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Max Failover Retries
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
      </div>

      {/* Assigned Gateways with Priority & Weight */}
      <div>
        <span className="mb-2 block font-semibold text-navy-800">
          Assigned Gateways, Priorities & Weights
        </span>
        <div className="space-y-2">
          {gateways.map((gw) => {
            const assigned = config.assignedGatewayIds.includes(gw.id)
            return (
              <div
                key={gw.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-surface-200 bg-surface-50 p-3"
              >
                <label className="flex items-center gap-2 font-semibold text-navy-900">
                  <input
                    type="checkbox"
                    checked={assigned}
                    onChange={() => toggleGateway(gw.id)}
                    className="h-4 w-4 rounded border-surface-300"
                  />
                  <span>{gw.name}</span>
                  <span className="font-normal text-navy-500">({gw.provider})</span>
                </label>

                {assigned && (
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-navy-600">
                      <span>Priority:</span>
                      <input
                        type="number"
                        min="1"
                        value={config.gatewayPriorities[gw.id] ?? gw.priority}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            gatewayPriorities: {
                              ...config.gatewayPriorities,
                              [gw.id]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-16 rounded border border-surface-300 px-2 py-1 text-xs"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-navy-600">
                      <span>Weight %:</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={config.weightedDistribution[gw.id] ?? gw.weightPercent}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            weightedDistribution: {
                              ...config.weightedDistribution,
                              [gw.id]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-16 rounded border border-surface-300 px-2 py-1 text-xs"
                      />
                    </label>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Currency-based Routing */}
      <div>
        <span className="mb-2 block font-semibold text-navy-800">
          Currency-Based Gateway Preference (Optional)
        </span>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CURRENCIES.map((cur) => (
            <div key={cur}>
              <label className="mb-1 block text-navy-600">{cur}</label>
              <select
                value={config.currencyRoutingMap[cur] ?? ''}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    currencyRoutingMap: {
                      ...config.currencyRoutingMap,
                      [cur]: e.target.value || undefined,
                    },
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-2 py-1.5 text-xs"
              >
                <option value="">Default Strategy</option>
                {gateways.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 font-medium text-navy-800">
        <input
          type="checkbox"
          checked={config.autoFailoverEnabled}
          onChange={(e) =>
            setConfig({ ...config, autoFailoverEnabled: e.target.checked })
          }
          className="h-4 w-4 rounded border-surface-300"
        />
        Enable Automatic Failover to Backup Gateway
      </label>

      <button
        type="submit"
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700"
      >
        <Save className="h-3.5 w-3.5" />
        Save Routing Configuration
      </button>
    </form>
  )
}
