import { useRef, useState } from 'react'
import { Save } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import SettlementSubNav from '../../components/settlements/SettlementSubNav'
import type { CurrencyCode } from '../../types'
import type {
  MerchantSettlementConfig,
  SettlementSchedule,
} from '../../types/settlement'
import {
  getMerchantSettlementConfigs,
  saveMerchantSettlementConfig,
} from '../../services/settlementService'

const ALL_CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']

export default function MerchantSettlementConfigPage() {
  const [configs, setConfigs] = useState<MerchantSettlementConfig[]>(() =>
    getMerchantSettlementConfigs()
  )
  const [selectedId, setSelectedId] = useState<string>(configs[0]?.merchantId ?? '')
  const [draft, setDraft] = useState<MerchantSettlementConfig | null>(
    configs[0] ? { ...configs[0], feeConfig: { ...configs[0].feeConfig } } : null
  )
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastSeqRef = useRef(0)

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    toastSeqRef.current += 1
    const id = toastSeqRef.current
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const selectMerchant = (id: string) => {
    setSelectedId(id)
    const found = configs.find((c) => c.merchantId === id)
    if (found) {
      setDraft({ ...found, feeConfig: { ...found.feeConfig }, currencies: [...found.currencies] })
    }
  }

  const toggleCurrency = (cur: CurrencyCode) => {
    if (!draft) return
    const exists = draft.currencies.includes(cur)
    setDraft({
      ...draft,
      currencies: exists
        ? draft.currencies.filter((c) => c !== cur)
        : [...draft.currencies, cur],
    })
  }

  const handleSave = () => {
    if (!draft) return
    if (!window.confirm(`Save settlement configuration changes for ${draft.merchantName}?`)) {
      return
    }
    const res = saveMerchantSettlementConfig(draft)
    if (!res.success) {
      addToast(res.error ?? 'Validation failed.', 'warning')
      return
    }
    const nextConfigs = getMerchantSettlementConfigs()
    setConfigs(nextConfigs)
    addToast(`Saved settlement configuration for ${draft.merchantName}.`, 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Merchant Settlement Configuration"
        description="Configure simulated schedules, settlement delays, thresholds, fee structures, and hold status per merchant."
      />

      <SettlementSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-navy-900">Merchants</h2>
          <div className="space-y-2">
            {configs.map((c) => (
              <button
                key={c.merchantId}
                type="button"
                onClick={() => selectMerchant(c.merchantId)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                  selectedId === c.merchantId
                    ? 'border-primary-500 bg-primary-50 text-primary-900'
                    : 'border-surface-200 bg-surface-50 text-navy-700 hover:bg-surface-100'
                }`}
              >
                <div>
                  <p className="font-semibold">{c.merchantName}</p>
                  <p className="text-[11px] text-navy-500">
                    {c.merchantId} · {c.schedule}
                  </p>
                </div>
                {c.onHold && (
                  <span className="rounded-md bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                    HOLD
                  </span>
                )}
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          {!draft ? (
            <p className="text-xs text-navy-500">Select a merchant to configure.</p>
          ) : (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-200 pb-3">
                <div>
                  <h2 className="text-base font-bold text-navy-900">
                    {draft.merchantName}
                  </h2>
                  <p className="text-navy-500">
                    Simulated settlement rules · Last updated {draft.updatedAt.slice(0, 10)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700"
                >
                  <Save className="h-4 w-4" />
                  Save Config
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Schedule</span>
                  <select
                    value={draft.schedule}
                    onChange={(e) =>
                      setDraft({ ...draft, schedule: e.target.value as SettlementSchedule })
                    }
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Custom">Custom</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Custom Cycle (Days)</span>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    disabled={draft.schedule !== 'Custom'}
                    value={draft.customCycleDays}
                    onChange={(e) =>
                      setDraft({ ...draft, customCycleDays: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs disabled:opacity-50"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Settlement Delay (Days)</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={draft.settlementDelayDays}
                    onChange={(e) =>
                      setDraft({ ...draft, settlementDelayDays: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Min Threshold (Minor)</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.minThresholdMinor}
                    onChange={(e) =>
                      setDraft({ ...draft, minThresholdMinor: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Gateway Fee (%)</span>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={25}
                    value={draft.feeConfig.gatewayFeePercent}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        feeConfig: {
                          ...draft.feeConfig,
                          gatewayFeePercent: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-navy-600">Platform Fee (%)</span>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={15}
                    value={draft.feeConfig.platformFeePercent}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        feeConfig: {
                          ...draft.feeConfig,
                          platformFeePercent: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
                  />
                </label>
              </div>

              <div>
                <p className="mb-2 font-medium text-navy-600">Settlement Currencies</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_CURRENCIES.map((c) => {
                    const active = draft.currencies.includes(c)
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleCurrency(c)}
                        className={`rounded-lg border px-3 py-1.5 font-semibold ${
                          active
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-surface-300 bg-surface-50 text-navy-600'
                        }`}
                      >
                        {c}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 font-medium text-navy-700">
                  <input
                    type="checkbox"
                    checked={draft.eligibleForSettlement}
                    onChange={(e) =>
                      setDraft({ ...draft, eligibleForSettlement: e.target.checked })
                    }
                  />
                  Eligible for Settlement
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-navy-700">
                  <input
                    type="checkbox"
                    checked={draft.onHold}
                    onChange={(e) => setDraft({ ...draft, onHold: e.target.checked })}
                  />
                  Simulate Settlement Hold
                </label>
              </div>

              {draft.onHold && (
                <label className="block space-y-1">
                  <span className="font-medium text-navy-600">Hold Reason</span>
                  <input
                    type="text"
                    value={draft.holdReason ?? ''}
                    onChange={(e) => setDraft({ ...draft, holdReason: e.target.value })}
                    placeholder="Reason for simulated settlement hold..."
                    className="w-full rounded-lg border border-orange-200 bg-orange-50/60 px-3 py-2 text-xs"
                  />
                </label>
              )}
            </div>
          )}
        </Card>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
