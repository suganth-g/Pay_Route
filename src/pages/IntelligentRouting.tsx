import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Play,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import type {
  CurrencyCode,
  RoutingDecisionResult,
  RoutingStrategy,
  SimulationPaymentMethod,
} from '../types'
import { SIMULATION_MERCHANTS } from '../data/simulationMockData'
import { simulateIntelligentRouting } from '../services/routingEngine'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'

const STRATEGIES: { value: RoutingStrategy; label: string; desc: string }[] = [
  { value: 'Smart', label: 'Smart Routing', desc: 'Balances success rate, latency, cost & availability' },
  { value: 'Weighted', label: 'Weighted Routing', desc: 'Distributes by configured gateway weights' },
  { value: 'Priority', label: 'Priority Routing', desc: 'Picks highest-priority eligible gateway' },
  { value: 'Cost-Based', label: 'Cost-Based Routing', desc: 'Prefers lowest processing fee (%)' },
  { value: 'Latency-Based', label: 'Latency-Based Routing', desc: 'Prefers lowest average response time' },
  { value: 'Failover', label: 'Failover Routing', desc: 'Uses primary with automatic backup switch' },
]

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']
const METHODS: SimulationPaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]

export default function IntelligentRouting() {
  const [amountInput, setAmountInput] = useState('5000.00')
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [country, setCountry] = useState('IN')
  const [paymentMethod, setPaymentMethod] = useState<SimulationPaymentMethod>('UPI')
  const [merchantId, setMerchantId] = useState(SIMULATION_MERCHANTS[0].merchantId)
  const [strategy, setStrategy] = useState<RoutingStrategy>('Smart')
  const [simulatePrimaryFailure, setSimulatePrimaryFailure] = useState(false)
  const [result, setResult] = useState<RoutingDecisionResult | null>(null)

  const handleSimulate = (e: React.FormEvent) => {
    e.preventDefault()
    const amountMinor = Math.max(100, Math.round((Number(amountInput) || 5000) * 100))
    const merchant =
      SIMULATION_MERCHANTS.find((m) => m.merchantId === merchantId) ??
      SIMULATION_MERCHANTS[0]

    const decision = simulateIntelligentRouting({
      amountMinor,
      currency,
      country,
      paymentMethod,
      merchantId: merchant.merchantId,
      merchantName: merchant.merchantName,
      strategy,
      simulatePrimaryFailure,
    })
    setResult(decision)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Intelligent Routing Engine & Simulator"
          description="Test all six routing strategies, evaluate custom rules, simulate failover, and persist decisions to Phase 4 transactions."
        />
        <Link
          to="/routing/rules"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
        >
          <GitBranch className="h-3.5 w-3.5" />
          Manage Routing Rules
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Simulator Form */}
        <Card className="p-6 xl:col-span-5">
          <form onSubmit={handleSimulate} className="space-y-4 text-xs">
            <h2 className="border-b border-surface-200 pb-2 text-sm font-semibold text-navy-900">
              Routing Simulation Input
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-medium text-navy-700">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-medium text-navy-700">Country</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="IN">India (IN)</option>
                  <option value="US">United States (US)</option>
                  <option value="GB">United Kingdom (GB)</option>
                  <option value="DE">Germany (DE)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as SimulationPaymentMethod)
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-medium text-navy-700">Merchant</label>
              <select
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              >
                {SIMULATION_MERCHANTS.map((m) => (
                  <option key={m.merchantId} value={m.merchantId}>
                    {m.merchantName} ({m.merchantId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block font-medium text-navy-700">
                Routing Strategy
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {STRATEGIES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStrategy(s.value)}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      strategy === s.value
                        ? 'border-primary-500 bg-primary-50 text-primary-800'
                        : 'border-surface-300 bg-surface-50 text-navy-700 hover:bg-surface-100'
                    }`}
                  >
                    <div className="font-semibold">{s.label}</div>
                    <div className="mt-0.5 text-[11px] text-navy-500">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 rounded-lg border border-surface-200 bg-surface-100 p-2.5">
              <input
                type="checkbox"
                checked={simulatePrimaryFailure}
                onChange={(e) => setSimulatePrimaryFailure(e.target.checked)}
                className="h-4 w-4 rounded border-surface-300"
              />
              <span className="font-medium text-navy-800">
                Simulate Primary Gateway Failure (Trigger Failover & Circuit Breaker)
              </span>
            </label>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
            >
              <Play className="h-4 w-4" />
              Simulate Routing
            </button>
          </form>
        </Card>

        {/* Routing Decision Output */}
        <Card className="p-6 xl:col-span-7">
          {!result ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <GitBranch className="h-10 w-10 text-navy-300" />
              <h3 className="mt-3 text-sm font-semibold text-navy-900">
                Ready to Simulate Intelligent Routing
              </h3>
              <p className="mt-1 max-w-md text-xs text-navy-500">
                Configure transaction parameters and click{' '}
                <strong>Simulate Routing</strong> to inspect rule evaluation, gateway
                scoring, failover execution, and the saved Phase 4 transaction.
              </p>
            </div>
          ) : (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-200 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-navy-900">
                    Routing Decision Explanation
                  </h2>
                  <p className="mt-0.5 text-navy-600">{result.explanation}</p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 font-semibold ${
                    result.finalStatus === 'Payment Successful'
                      ? 'border-success-200 bg-success-50 text-success-700'
                      : 'border-danger-200 bg-danger-50 text-danger-700'
                  }`}
                >
                  {result.finalStatus}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-surface-200 bg-surface-100 p-4 sm:grid-cols-4">
                <div>
                  <dt className="text-navy-500">Strategy Used</dt>
                  <dd className="mt-0.5 font-semibold text-navy-900">
                    {result.strategyUsed}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Final Gateway</dt>
                  <dd className="mt-0.5 font-semibold text-primary-700">
                    {result.finalGatewayName ?? 'None'}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Retries</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                    {result.retryCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Response Time</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                    {result.responseTimeMs} ms
                  </dd>
                </div>
              </dl>

              {/* Execution Timeline */}
              <div>
                <h3 className="mb-2 font-semibold text-navy-800">
                  Routing Execution Timeline
                </h3>
                <ol className="space-y-2">
                  {result.executionTimeline.map((step, i) => (
                    <li
                      key={`${step.step}-${i}`}
                      className="flex items-start gap-2.5 rounded-lg border border-surface-200 bg-surface-50 p-2.5"
                    >
                      {step.status === 'completed' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
                      ) : step.status === 'retried' ? (
                        <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" />
                      )}
                      <div className="flex-1">
                        <div className="flex justify-between font-semibold text-navy-900">
                          <span>{step.step}</span>
                          <span className="font-mono text-navy-500">
                            {step.durationMs} ms
                          </span>
                        </div>
                        <p className="text-navy-600">{step.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Rejected Gateways */}
              {result.rejectedGateways.length > 0 && (
                <div>
                  <h3 className="mb-1.5 font-semibold text-navy-800">
                    Rejected Gateways ({result.rejectedGateways.length})
                  </h3>
                  <ul className="space-y-1 text-navy-600">
                    {result.rejectedGateways.map((rg) => (
                      <li key={rg.gatewayName}>
                        <strong>{rg.gatewayName}:</strong> {rg.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2">
                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 font-semibold text-white hover:bg-navy-800"
                >
                  View Saved Transaction in Ledger
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
