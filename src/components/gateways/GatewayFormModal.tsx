import { useState } from 'react'
import { X } from 'lucide-react'
import type {
  CurrencyCode,
  ManagedGateway,
  ManagedGatewayStatus,
  SimulationPaymentMethod,
} from '../../types'
import type { CreateGatewayInput } from '../../services/gatewayService'

interface GatewayFormModalProps {
  initialGateway?: ManagedGateway | null
  onClose: () => void
  onSave: (data: CreateGatewayInput) => void
}

const PROVIDERS = ['Razorpay', 'Stripe', 'PayU', 'Cashfree', 'Adyen']
const STATUSES: ManagedGatewayStatus[] = [
  'Active',
  'Inactive',
  'Degraded',
  'Maintenance',
  'Failed',
]
const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']
const METHODS: SimulationPaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]

export default function GatewayFormModal({
  initialGateway,
  onClose,
  onSave,
}: GatewayFormModalProps) {
  const [name, setName] = useState(initialGateway?.name ?? '')
  const [provider, setProvider] = useState(initialGateway?.provider ?? 'Razorpay')
  const [status, setStatus] = useState<ManagedGatewayStatus>(
    initialGateway?.status ?? 'Active'
  )
  const [enabled, setEnabled] = useState(initialGateway?.enabled ?? true)
  const [priority, setPriority] = useState(String(initialGateway?.priority ?? 1))
  const [weightPercent, setWeightPercent] = useState(
    String(initialGateway?.weightPercent ?? 20)
  )
  const [feePercent, setFeePercent] = useState(String(initialGateway?.feePercent ?? 1.8))
  const flatFeeMinor = String(initialGateway?.flatFeeMinor ?? 200)
  const [minAmountMinor, setMinAmountMinor] = useState(
    String(initialGateway?.minAmountMinor ?? 100)
  )
  const [maxAmountMinor, setMaxAmountMinor] = useState(
    String(initialGateway?.maxAmountMinor ?? 50000000)
  )
  const [timeoutThresholdMs, setTimeoutThresholdMs] = useState(
    String(initialGateway?.timeoutThresholdMs ?? 3000)
  )
  const [healthThresholdPercent, setHealthThresholdPercent] = useState(
    String(initialGateway?.healthThresholdPercent ?? 95)
  )
  const [supportedCurrencies, setSupportedCurrencies] = useState<CurrencyCode[]>(
    initialGateway?.supportedCurrencies ?? ['INR']
  )
  const [supportedMethods, setSupportedMethods] = useState<SimulationPaymentMethod[]>(
    initialGateway?.supportedMethods ?? ['UPI', 'Credit Card']
  )
  const [merchantCode, setMerchantCode] = useState(
    initialGateway?.merchantCode ?? 'SIM_MERCH_NEW'
  )
  const [apiKeyLabel, setApiKeyLabel] = useState(
    initialGateway?.apiKeyLabel ?? 'sim_test_key_xxxx'
  )
  const [error, setError] = useState<string | null>(null)

  const toggleCurrency = (c: CurrencyCode) => {
    setSupportedCurrencies((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    )
  }

  const toggleMethod = (m: SimulationPaymentMethod) => {
    setSupportedMethods((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Gateway name is required.')
      return
    }
    if (supportedCurrencies.length === 0) {
      setError('Select at least one supported currency.')
      return
    }
    if (supportedMethods.length === 0) {
      setError('Select at least one supported payment method.')
      return
    }
    setError(null)
    onSave({
      name: name.trim(),
      provider,
      status,
      enabled,
      priority: Math.max(1, Number(priority) || 1),
      weightPercent: Math.max(0, Math.min(100, Number(weightPercent) || 0)),
      feePercent: Math.max(0, Number(feePercent) || 0),
      flatFeeMinor: Math.max(0, Number(flatFeeMinor) || 0),
      minAmountMinor: Math.max(0, Number(minAmountMinor) || 100),
      maxAmountMinor: Math.max(100, Number(maxAmountMinor) || 50000000),
      timeoutThresholdMs: Math.max(500, Number(timeoutThresholdMs) || 3000),
      healthThresholdPercent: Math.max(
        50,
        Math.min(100, Number(healthThresholdPercent) || 95)
      ),
      supportedCurrencies,
      supportedMethods,
      merchantCode: merchantCode.trim() || 'SIM_MERCH',
      apiKeyLabel: apiKeyLabel.trim() || 'sim_test_key_xxxx',
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-surface-300 bg-surface-50 p-6 shadow-modal">
        <div className="flex items-center justify-between border-b border-surface-200 pb-3">
          <h2 className="text-base font-semibold text-navy-900">
            {initialGateway ? 'Edit Simulated Gateway' : 'Add Simulated Gateway'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-navy-400 hover:bg-surface-200 hover:text-navy-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {error && (
            <div className="rounded-lg border border-danger-200 bg-danger-50 p-2.5 text-danger-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-navy-700">Gateway Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Razorpay India"
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm text-navy-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">Provider</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm text-navy-900"
              >
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ManagedGatewayStatus)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm text-navy-900"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 pt-5">
              <input
                id="gw-enabled"
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-surface-300"
              />
              <label htmlFor="gw-enabled" className="font-medium text-navy-800">
                Gateway Enabled for Routing
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block font-medium text-navy-700">Priority</label>
              <input
                type="number"
                min="1"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">Weight (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={weightPercent}
                onChange={(e) => setWeightPercent(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">Fee (%)</label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={feePercent}
                onChange={(e) => setFeePercent(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Timeout (ms)
              </label>
              <input
                type="number"
                min="500"
                value={timeoutThresholdMs}
                onChange={(e) => setTimeoutThresholdMs(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Min Amount (minor)
              </label>
              <input
                type="number"
                min="0"
                value={minAmountMinor}
                onChange={(e) => setMinAmountMinor(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Max Amount (minor)
              </label>
              <input
                type="number"
                min="100"
                value={maxAmountMinor}
                onChange={(e) => setMaxAmountMinor(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Health Threshold (%)
              </label>
              <input
                type="number"
                min="50"
                max="100"
                value={healthThresholdPercent}
                onChange={(e) => setHealthThresholdPercent(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-medium text-navy-700">
              Supported Currencies
            </span>
            <div className="flex flex-wrap gap-2">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCurrency(c)}
                  className={`rounded-md border px-3 py-1.5 font-semibold ${
                    supportedCurrencies.includes(c)
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-surface-300 bg-surface-50 text-navy-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-medium text-navy-700">
              Supported Payment Methods
            </span>
            <div className="flex flex-wrap gap-2">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMethod(m)}
                  className={`rounded-md border px-3 py-1.5 font-semibold ${
                    supportedMethods.includes(m)
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-surface-300 bg-surface-50 text-navy-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Dummy Merchant Code (Simulated)
              </label>
              <input
                type="text"
                value={merchantCode}
                onChange={(e) => setMerchantCode(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Dummy API Key Label (No Real Secrets)
              </label>
              <input
                type="text"
                value={apiKeyLabel}
                onChange={(e) => setApiKeyLabel(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-surface-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-surface-300 px-4 py-2 font-medium text-navy-700 hover:bg-surface-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700"
            >
              {initialGateway ? 'Save Changes' : 'Create Gateway'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
