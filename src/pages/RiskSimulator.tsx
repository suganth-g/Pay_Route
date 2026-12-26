import { useRef, useState } from 'react'
import { Play, ShieldCheck } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../components/ui/Toast'
import RiskSubNav from '../components/risk/RiskSubNav'
import {
  RiskDecisionBadge,
  RiskLevelBadge,
} from '../components/risk/RiskBadges'
import type { CurrencyCode, SimulationPaymentMethod } from '../types'
import type { RiskAssessment } from '../types/riskFraud'
import { evaluateRisk } from '../services/riskEngineService'
import { getMerchants } from '../services/merchantService'
import { formatCurrencyFromMinor } from '../utils/currency'

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']
const METHODS: SimulationPaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]

export default function RiskSimulator() {
  const merchants = getMerchants()
  const defaultMerchant = merchants[0] ?? {
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
  }

  const [merchantId, setMerchantId] = useState(defaultMerchant.merchantId)
  const [amountMajor, setAmountMajor] = useState('18500')
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [paymentMethod, setPaymentMethod] =
    useState<SimulationPaymentMethod>('Credit Card')
  const [country, setCountry] = useState('IN')
  const [customerEmail, setCustomerEmail] = useState('buyer@example.com')
  const [deviceId, setDeviceId] = useState('dev_sim_401')
  const [ipAddress, setIpAddress] = useState('103.21.44.18')
  const [velocityCount1h, setVelocityCount1h] = useState('3')
  const [isNewDevice, setIsNewDevice] = useState(true)
  const [geoMismatch, setGeoMismatch] = useState(false)
  const [persistResult, setPersistResult] = useState(true)
  const [result, setResult] = useState<RiskAssessment | null>(null)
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

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault()
    const amountNum = Number(amountMajor)
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      addToast('Enter a valid positive transaction amount.', 'warning')
      return
    }
    const merchant = merchants.find((m) => m.merchantId === merchantId)
    const assessment = evaluateRisk({
      merchantId,
      merchantName: merchant?.merchantName ?? merchantId,
      amountMinor: Math.round(amountNum * 100),
      currency,
      paymentMethod,
      country,
      customerEmail: customerEmail.trim() || undefined,
      deviceId: deviceId.trim() || undefined,
      ipAddress: ipAddress.trim() || undefined,
      velocityCount1h: velocityCount1h.trim() ? Number(velocityCount1h) : undefined,
      isNewDevice,
      geoMismatch,
      persist: persistResult,
    })
    setResult(assessment)
    addToast(
      `Evaluated ${assessment.referenceId}: ${assessment.decision} (${assessment.riskScore}/100).`,
      assessment.decision === 'BLOCK'
        ? 'warning'
        : assessment.decision === 'ALLOW'
          ? 'success'
          : 'info'
    )
  }

  const scoreColor =
    result && result.riskScore >= 80
      ? 'bg-danger-500'
      : result && result.riskScore >= 60
        ? 'bg-orange-500'
        : result && result.riskScore >= 35
          ? 'bg-warning-500'
          : 'bg-success-500'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk & Fraud Simulator"
        description="Test transaction risk scoring, blocklist/allowlist overrides, velocity triggers, and alert creation in real time."
      />

      <RiskSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-sm font-semibold text-navy-900">
            Simulation Payload
          </h2>
          <form onSubmit={handleRun} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">Merchant</span>
                <select
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                >
                  {merchants.map((m) => (
                    <option key={m.merchantId} value={m.merchantId}>
                      {m.merchantName} ({m.merchantId})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">
                  Amount (Major Units)
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amountMajor}
                  onChange={(e) => setAmountMajor(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">Currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">Payment Method</span>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as SimulationPaymentMethod)
                  }
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                >
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">Country (ISO-2)</span>
                <input
                  type="text"
                  maxLength={2}
                  value={country}
                  onChange={(e) => setCountry(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">
                  Velocity Override (Attempts / 1h)
                </span>
                <input
                  type="number"
                  min={0}
                  value={velocityCount1h}
                  onChange={(e) => setVelocityCount1h(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">Customer Email</span>
                <input
                  type="text"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-navy-600">IP Address</span>
                <input
                  type="text"
                  value={ipAddress}
                  onChange={(e) => setIpAddress(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-medium text-navy-600">Device ID</span>
                <input
                  type="text"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-navy-700">
                <input
                  type="checkbox"
                  checked={isNewDevice}
                  onChange={(e) => setIsNewDevice(e.target.checked)}
                  className="rounded border-surface-300 text-primary-600"
                />
                New Device
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-navy-700">
                <input
                  type="checkbox"
                  checked={geoMismatch}
                  onChange={(e) => setGeoMismatch(e.target.checked)}
                  className="rounded border-surface-300 text-primary-600"
                />
                Geo Mismatch
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-navy-700">
                <input
                  type="checkbox"
                  checked={persistResult}
                  onChange={(e) => setPersistResult(e.target.checked)}
                  className="rounded border-surface-300 text-primary-600"
                />
                Save Assessment & Alerts
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <Play className="h-4 w-4" />
              Evaluate Risk Score
            </button>
          </form>
        </Card>

        {/* Result Panel */}
        <Card>
          {!result ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center">
              <ShieldCheck className="h-10 w-10 text-navy-300" />
              <p className="mt-3 text-sm font-semibold text-navy-800">
                Run a Risk Simulation
              </p>
              <p className="mt-1 max-w-xs text-xs text-navy-500">
                Submit a transaction payload to inspect the composite score, triggered rules, and fraud decision trace.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-200 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-primary-600">
                    {result.referenceId}
                  </p>
                  <h3 className="text-base font-bold text-navy-900">
                    {result.merchantName}
                  </h3>
                  <p className="text-xs text-navy-500">
                    {formatCurrencyFromMinor(result.amountMinor, result.currency)} ·{' '}
                    {result.paymentMethod} · {result.country}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <RiskLevelBadge level={result.riskLevel} />
                  <RiskDecisionBadge decision={result.decision} />
                </div>
              </div>

              {/* Score Gauge */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-navy-600">
                    Composite Risk Score
                  </span>
                  <span className="text-2xl font-bold text-navy-900">
                    {result.riskScore}
                    <span className="text-xs font-medium text-navy-400">
                      {' '}
                      / 100
                    </span>
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-surface-200">
                  <div
                    className={`h-full transition-all duration-300 ${scoreColor}`}
                    style={{ width: `${result.riskScore}%` }}
                  />
                </div>
                <p className="text-xs text-navy-600">{result.explanation}</p>
              </div>

              {/* Triggered Rules */}
              <div>
                <h4 className="mb-2 text-xs font-semibold text-navy-800">
                  Triggered Rules ({result.triggeredRules.length})
                </h4>
                {result.triggeredRules.length === 0 ? (
                  <p className="rounded-lg border border-surface-200 bg-surface-100 p-3 text-xs text-navy-500">
                    No dynamic rules triggered for this evaluation.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {result.triggeredRules.map((rule) => (
                      <div
                        key={rule.ruleId}
                        className="rounded-lg border border-surface-200 bg-surface-50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-navy-900">
                            {rule.ruleName}
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="font-semibold text-danger-600">
                              +{rule.scoreImpact}
                            </span>
                            <RiskDecisionBadge decision={rule.action} />
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-navy-500">
                          {rule.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Signals */}
              <div>
                <h4 className="mb-2 text-xs font-semibold text-navy-800">
                  Behavioral & List Signals ({result.signals.length})
                </h4>
                <div className="space-y-2">
                  {result.signals.map((sig) => (
                    <div
                      key={sig.key}
                      className="flex items-start justify-between gap-3 rounded-lg border border-surface-200 bg-surface-100/60 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-navy-900">{sig.label}</p>
                        <p className="mt-0.5 text-navy-500">{sig.detail}</p>
                      </div>
                      <span className="shrink-0 font-semibold text-navy-800">
                        +{sig.scoreContribution}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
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
