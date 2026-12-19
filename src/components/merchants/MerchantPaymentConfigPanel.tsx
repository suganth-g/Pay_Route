import { useState } from 'react'
import { CheckCircle2, Save } from 'lucide-react'
import type { CurrencyCode, MerchantPaymentConfig, SimulationPaymentMethod } from '../../types'
import {
  getMerchantConfiguration,
  saveMerchantPaymentConfig,
} from '../../services/merchantConfigurationService'

interface MerchantPaymentConfigPanelProps {
  merchantId: string
  onSaved?: () => void
}

const METHODS: SimulationPaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]
const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']

export default function MerchantPaymentConfigPanel({
  merchantId,
  onSaved,
}: MerchantPaymentConfigPanelProps) {
  const [config, setConfig] = useState<MerchantPaymentConfig>(
    () => getMerchantConfiguration(merchantId).payment
  )
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaved(false)
    const res = saveMerchantPaymentConfig(merchantId, config)
    if (!res.success) {
      setError(res.error ?? 'Invalid configuration.')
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
          Merchant payment configuration saved.
        </div>
      )}

      <div>
        <span className="mb-2 block font-semibold text-navy-800">
          Enabled Payment Methods
        </span>
        <div className="flex flex-wrap gap-2">
          {METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  enabledMethods: {
                    ...prev.enabledMethods,
                    [m]: !prev.enabledMethods[m],
                  },
                }))
              }
              className={`rounded-lg border px-3 py-1.5 font-semibold ${
                config.enabledMethods[m]
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-surface-300 bg-surface-50 text-navy-500'
              }`}
            >
              {m} {config.enabledMethods[m] ? '✓' : '×'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-2 block font-semibold text-navy-800">
          Supported Currencies
        </span>
        <div className="flex flex-wrap gap-2">
          {CURRENCIES.map((c) => {
            const active = config.supportedCurrencies.includes(c)
            return (
              <button
                key={c}
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    supportedCurrencies: active
                      ? prev.supportedCurrencies.filter((x) => x !== c)
                      : [...prev.supportedCurrencies, c],
                  }))
                }
                className={`rounded-lg border px-3 py-1.5 font-semibold ${
                  active
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-surface-300 bg-surface-50 text-navy-500'
                }`}
              >
                {c}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Min Transaction (Minor)
          </label>
          <input
            type="number"
            min="0"
            value={config.minTransactionMinor}
            onChange={(e) =>
              setConfig({ ...config, minTransactionMinor: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Max Transaction (Minor)
          </label>
          <input
            type="number"
            min="1"
            value={config.maxTransactionMinor}
            onChange={(e) =>
              setConfig({ ...config, maxTransactionMinor: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Refund Limit (Minor)
          </label>
          <input
            type="number"
            min="1"
            value={config.refundLimitMinor}
            onChange={(e) =>
              setConfig({ ...config, refundLimitMinor: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Daily Limit (Minor)
          </label>
          <input
            type="number"
            min="1"
            value={config.dailyLimitMinor}
            onChange={(e) =>
              setConfig({ ...config, dailyLimitMinor: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Monthly Limit (Minor)
          </label>
          <input
            type="number"
            min="1"
            value={config.monthlyLimitMinor}
            onChange={(e) =>
              setConfig({ ...config, monthlyLimitMinor: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium text-navy-700">
            Processing Fee (%)
          </label>
          <input
            type="number"
            step="0.05"
            min="0"
            value={config.processingFeePercent}
            onChange={(e) =>
              setConfig({
                ...config,
                processingFeePercent: Number(e.target.value),
              })
            }
            className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="max-w-xs">
        <label className="mb-1 block font-medium text-navy-700">
          Settlement Preference
        </label>
        <select
          value={config.settlementCycle}
          onChange={(e) =>
            setConfig({
              ...config,
              settlementCycle: e.target.value as 'Instant' | 'T+1' | 'T+2',
            })
          }
          className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
        >
          <option value="Instant">Instant Settlement</option>
          <option value="T+1">T+1 Business Day</option>
          <option value="T+2">T+2 Business Days</option>
        </select>
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700"
      >
        <Save className="h-3.5 w-3.5" />
        Save Payment Configuration
      </button>
    </form>
  )
}
