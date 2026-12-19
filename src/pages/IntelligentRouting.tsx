import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GitBranch, Play } from 'lucide-react'
import type {
  CurrencyCode,
  RoutingDecisionResult,
  RoutingStrategy,
  SimulationPaymentMethod,
} from '../types'
import { getMerchants } from '../services/merchantService'
import { simulateIntelligentRouting } from '../services/routingEngine'
import { getRoutingEngineSettings } from '../services/routingHistoryService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import RoutingSubNav from '../components/routing/RoutingSubNav'
import RoutingDecisionViewer from '../components/routing/RoutingDecisionViewer'

const STRATEGIES: { value: RoutingStrategy; label: string; desc: string }[] = [
  {
    value: 'Best Performance',
    label: 'Best Performance',
    desc: 'Weighted score of success, latency, cost & uptime',
  },
  {
    value: 'Lowest Cost',
    label: 'Lowest Cost',
    desc: 'Prefers lowest processing fee (%)',
  },
  {
    value: 'Highest Success Rate',
    label: 'Highest Success Rate',
    desc: 'Selects gateway with peak success %',
  },
  {
    value: 'Priority Based',
    label: 'Priority Based',
    desc: 'Picks highest-priority eligible gateway',
  },
  {
    value: 'Weighted Distribution',
    label: 'Weighted Distribution',
    desc: 'Deterministic weighted traffic split',
  },
  {
    value: 'Rule Based',
    label: 'Rule Based',
    desc: 'Prioritizes custom matching routing rules',
  },
]

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']
const METHODS: SimulationPaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]

function makeSimRef(): string {
  return `REF-RT-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`
}

export default function IntelligentRouting() {
  const merchants = getMerchants()
  const [amountInput, setAmountInput] = useState('5000.00')
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [country, setCountry] = useState('IN')
  const [paymentMethod, setPaymentMethod] = useState<SimulationPaymentMethod>('UPI')
  const [merchantId, setMerchantId] = useState(
    merchants[0]?.merchantId ?? 'MER-101'
  )
  const [referenceId, setReferenceId] = useState<string>(() => makeSimRef())
  const [strategy, setStrategy] = useState<RoutingStrategy>(
    () => getRoutingEngineSettings().defaultStrategy
  )
  const [simulatePrimaryFailure, setSimulatePrimaryFailure] = useState(false)
  const [result, setResult] = useState<RoutingDecisionResult | null>(null)

  const handleSimulate = (e: React.FormEvent) => {
    e.preventDefault()
    const amountMinor = Math.max(100, Math.round((Number(amountInput) || 5000) * 100))
    const merchant =
      merchants.find((m) => m.merchantId === merchantId) ?? merchants[0]

    const decision = simulateIntelligentRouting({
      amountMinor,
      currency,
      country,
      paymentMethod,
      merchantId: merchant?.merchantId ?? merchantId,
      merchantName: merchant?.merchantName ?? 'Simulated Merchant',
      strategy,
      simulatePrimaryFailure,
      referenceId,
    })
    setResult(decision)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Intelligent Routing & Interactive Simulator"
          description="Simulate deterministic routing strategies, evaluate merchant policies and rules, test duplicate protection, and inspect routing decisions."
        />
        <Link
          to="/routing/rules"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
        >
          <GitBranch className="h-3.5 w-3.5" />
          Manage Routing Rules
        </Link>
      </div>

      <RoutingSubNav />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Simulator Form */}
        <Card className="p-6 xl:col-span-5">
          <form onSubmit={handleSimulate} className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-surface-200 pb-2">
              <h2 className="text-sm font-semibold text-navy-900">
                Routing Simulation Input
              </h2>
              <button
                type="button"
                onClick={() => setReferenceId(makeSimRef())}
                className="font-semibold text-primary-600 hover:text-primary-700"
              >
                New Reference
              </button>
            </div>

            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Reference ID (Duplicate Protection Key)
              </label>
              <input
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 font-mono text-xs"
              />
            </div>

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
                {merchants.map((m) => (
                  <option key={m.merchantId} value={m.merchantId}>
                    {m.merchantName} ({m.merchantId} · {m.status})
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

        {/* Routing Decision Viewer */}
        <Card className="p-6 xl:col-span-7">
          {!result ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <GitBranch className="h-10 w-10 text-navy-300" />
              <h3 className="mt-3 text-sm font-semibold text-navy-900">
                Ready to Simulate Intelligent Routing
              </h3>
              <p className="mt-1 max-w-md text-xs text-navy-500">
                Configure transaction parameters and click{' '}
                <strong>Simulate Routing</strong> to inspect rule evaluation,
                gateway scoring, failover execution, and Routing History persistence.
              </p>
            </div>
          ) : (
            <RoutingDecisionViewer decision={result} currency={currency} />
          )}
        </Card>
      </div>
    </div>
  )
}
