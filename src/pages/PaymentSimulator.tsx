import { useEffect, useRef, useState } from 'react'
import { Play, RotateCcw, ShieldAlert, Sparkles } from 'lucide-react'
import type {
  CurrencyCode,
  GatewayId,
  ProcessingStepState,
  SimulatedTransaction,
  SimulationOutcome,
  SimulationPaymentMethod,
} from '../types'
import {
  METHOD_METADATA_LABELS,
  SIMULATION_GATEWAYS,
} from '../data/simulationMockData'
import { getMerchants } from '../services/merchantService'
import {
  createSimulatedPayment,
  getTransactions,
  resolveSmartGateway,
} from '../services/simulationService'
import { getAppSettings } from '../services/settingsService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import ProcessingAnimationCard from '../components/simulator/ProcessingAnimationCard'

const PAYMENT_METHODS: SimulationPaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']

const OUTCOMES: { value: SimulationOutcome; label: string; hint: string }[] = [
  { value: 'Success', label: 'Success', hint: 'Completes with GW_200_APPROVED' },
  { value: 'Failure', label: 'Failure', hint: 'Declines with GW_402_DECLINED' },
  { value: 'Pending', label: 'Pending', hint: 'Holds at GW_202_PENDING_ACK' },
  { value: 'Timeout', label: 'Timeout', hint: 'Exceeds SLA with GW_504_TIMEOUT' },
]

function generateReferenceId(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `REF-PR-${datePart}-${rand}`
}

function buildInitialSteps(): ProcessingStepState[] {
  return [
    {
      key: 'REQUEST_RECEIVED',
      label: 'Payment Request Received',
      description: 'Ingest simulated payment payload and assign trace ID.',
      status: 'waiting',
    },
    {
      key: 'REQUEST_VALIDATION',
      label: 'Request Validation',
      description: 'Validate merchant, currency, amount, and fictional method metadata.',
      status: 'waiting',
    },
    {
      key: 'ROUTING_DECISION',
      label: 'Routing Decision',
      description: 'Evaluate preferred gateway or smart orchestration rules.',
      status: 'waiting',
    },
    {
      key: 'GATEWAY_COMMUNICATION',
      label: 'Gateway Communication',
      description: 'Dispatch simulated authorization request to selected gateway.',
      status: 'waiting',
    },
    {
      key: 'GATEWAY_RESPONSE',
      label: 'Gateway Response',
      description: 'Receive simulated gateway response code and latency metrics.',
      status: 'waiting',
    },
    {
      key: 'FINAL_STATUS',
      label: 'Final Transaction Status',
      description: 'Commit simulated transaction lifecycle state to local ledger.',
      status: 'waiting',
    },
  ]
}

export default function PaymentSimulator() {
  const merchants = getMerchants()
  const defaultCurrency = getAppSettings().paymentDisplay.defaultCurrency
  const [referenceId, setReferenceId] = useState<string>(() => generateReferenceId())
  const [merchantId, setMerchantId] = useState<string>(merchants[0]?.merchantId ?? 'MER-101')
  const [amountInput, setAmountInput] = useState<string>('2450.00')
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency)
  const [paymentMethod, setPaymentMethod] = useState<SimulationPaymentMethod>('UPI')
  const [preferredGateway, setPreferredGateway] = useState<GatewayId | 'AUTO'>('AUTO')
  const [outcome, setOutcome] = useState<SimulationOutcome>('Success')
  const [formError, setFormError] = useState<string | null>(null)

  const [isRunning, setIsRunning] = useState(false)
  const [steps, setSteps] = useState<ProcessingStepState[]>(() => buildInitialSteps())
  const [progressPercent, setProgressPercent] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [resultTransaction, setResultTransaction] =
    useState<SimulatedTransaction | null>(null)

  const timersRef = useRef<number[]>([])

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }

  useEffect(() => {
    return () => clearTimers()
  }, [])

  const handleReset = () => {
    clearTimers()
    setIsRunning(false)
    setReferenceId(generateReferenceId())
    setAmountInput('2450.00')
    setCurrency('INR')
    setPaymentMethod('UPI')
    setPreferredGateway('AUTO')
    setOutcome('Success')
    setFormError(null)
    setSteps(buildInitialSteps())
    setProgressPercent(0)
    setElapsedMs(0)
    setResultTransaction(null)
  }

  const handleStartSimulation = (e: React.FormEvent) => {
    e.preventDefault()
    if (isRunning) return

    const parsedAmount = Number(amountInput)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Please enter a valid positive simulated amount.')
      return
    }
    if (!referenceId.trim()) {
      setFormError('Transaction reference ID is required.')
      return
    }
    const duplicateRef = getTransactions().some(
      (t) => t.referenceId.toLowerCase() === referenceId.trim().toLowerCase()
    )
    if (duplicateRef) {
      setFormError(
        'A simulated transaction with this Reference ID already exists. Click "New Reference" or enter a unique ID.'
      )
      return
    }
    setFormError(null)

    const merchant =
      merchants.find((m) => m.merchantId === merchantId) ?? merchants[0]
    const amountMinor = Math.round(parsedAmount * 100)
    const { gateway, reason } = resolveSmartGateway(preferredGateway, paymentMethod)

    clearTimers()
    setIsRunning(true)
    setResultTransaction(null)
    setProgressPercent(8)
    setElapsedMs(0)

    const initialSteps = buildInitialSteps()
    initialSteps[2].description = reason
    initialSteps[3].description = `Dispatching simulated payload to ${gateway}.`
    setSteps(initialSteps)

    const stepDelay = outcome === 'Timeout' ? 420 : 300
    const stepDurations = [45, 65, 90, outcome === 'Timeout' ? 1420 : 190, 60, 40]

    for (let i = 0; i < initialSteps.length; i++) {
      const startAt = i * stepDelay
      const timerId = window.setTimeout(() => {
        setElapsedMs((prev) => prev + stepDurations[i])
        setProgressPercent(Math.round(((i + 1) / initialSteps.length) * 100))

        setSteps((prev) =>
          prev.map((step, idx) => {
            if (idx < i) {
              return { ...step, status: 'completed', durationMs: stepDurations[idx] }
            }
            if (idx === i) {
              const isLast = i === initialSteps.length - 1
              if (isLast) {
                const finalStatus =
                  outcome === 'Success'
                    ? 'completed'
                    : outcome === 'Pending'
                      ? 'pending'
                      : 'failed'
                return {
                  ...step,
                  status: finalStatus,
                  durationMs: stepDurations[idx],
                }
              }
              return { ...step, status: 'active' }
            }
            return step
          })
        )

        if (i === initialSteps.length - 1) {
          const finishTimer = window.setTimeout(() => {
            const result = createSimulatedPayment({
              referenceId,
              merchantId: merchant.merchantId,
              merchantName: merchant.merchantName,
              amountMinor,
              currency,
              paymentMethod,
              preferredGateway,
              outcome,
            })
            setResultTransaction(result.transaction)
            setIsRunning(false)
          }, 220)
          timersRef.current.push(finishTimer)
        }
      }, startAt)

      timersRef.current.push(timerId)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <PageHeader
          title="Payment Simulator"
          description="Simulate end-to-end payment orchestration, smart gateway routing, and deterministic lifecycle outcomes."
        />
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          <Sparkles className="h-3.5 w-3.5" />
          100% Simulated · No Real Gateways
        </span>
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-surface-300 bg-surface-50 px-4 py-3 text-xs text-navy-600 shadow-xs">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
        <p>
          <span className="font-semibold text-navy-900">Sandbox Safety Notice:</span>{' '}
          This simulator uses fictional test metadata only. Do not enter real card
          numbers, CVV, PIN, OTP, or bank credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Simulation Configuration Form */}
        <Card className="p-6 xl:col-span-5">
          <form onSubmit={handleStartSimulation} className="space-y-4">
            <div className="flex items-center justify-between border-b border-surface-200 pb-3">
              <h2 className="text-base font-semibold text-navy-900">
                Simulation Parameters
              </h2>
              <button
                type="button"
                onClick={() => setReferenceId(generateReferenceId())}
                disabled={isRunning}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 disabled:opacity-50"
              >
                New Reference
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="sim-ref"
                className="mb-1.5 block text-xs font-medium text-navy-700"
              >
                Transaction Reference ID
              </label>
              <input
                id="sim-ref"
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                disabled={isRunning}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 font-mono text-sm text-navy-900 focus:border-primary-500 focus:outline-none disabled:bg-surface-100"
              />
            </div>

            <div>
              <label
                htmlFor="sim-merchant"
                className="mb-1.5 block text-xs font-medium text-navy-700"
              >
                Merchant
              </label>
              <select
                id="sim-merchant"
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                disabled={isRunning}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none disabled:bg-surface-100"
              >
                {merchants.map((m) => (
                  <option key={m.merchantId} value={m.merchantId}>
                    {m.merchantName} ({m.merchantId})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="sim-amount"
                  className="mb-1.5 block text-xs font-medium text-navy-700"
                >
                  Simulated Amount
                </label>
                <input
                  id="sim-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  disabled={isRunning}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none disabled:bg-surface-100"
                />
              </div>

              <div>
                <label
                  htmlFor="sim-currency"
                  className="mb-1.5 block text-xs font-medium text-navy-700"
                >
                  Currency
                </label>
                <select
                  id="sim-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  disabled={isRunning}
                  className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none disabled:bg-surface-100"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="sim-method"
                className="mb-1.5 block text-xs font-medium text-navy-700"
              >
                Payment Method (Fictional Metadata Only)
              </label>
              <select
                id="sim-method"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as SimulationPaymentMethod)
                }
                disabled={isRunning}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none disabled:bg-surface-100"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-navy-500">
                {METHOD_METADATA_LABELS[paymentMethod]}
              </p>
            </div>

            <div>
              <label
                htmlFor="sim-gateway"
                className="mb-1.5 block text-xs font-medium text-navy-700"
              >
                Preferred Gateway
              </label>
              <select
                id="sim-gateway"
                value={preferredGateway}
                onChange={(e) =>
                  setPreferredGateway(e.target.value as GatewayId | 'AUTO')
                }
                disabled={isRunning}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none disabled:bg-surface-100"
              >
                <option value="AUTO">Auto (Smart Orchestration Route)</option>
                {SIMULATION_GATEWAYS.map((gw) => (
                  <option key={gw.id} value={gw.id}>
                    {gw.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-navy-700">
                Deterministic Simulation Outcome
              </span>
              <div className="grid grid-cols-2 gap-2">
                {OUTCOMES.map((item) => {
                  const isSelected = outcome === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={isRunning}
                      onClick={() => setOutcome(item.value)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        isSelected
                          ? 'border-primary-500 bg-primary-50 text-primary-800'
                          : 'border-surface-300 bg-surface-50 text-navy-700 hover:bg-surface-100'
                      }`}
                    >
                      <div className="text-xs font-semibold">{item.label}</div>
                      <div className="text-[11px] text-navy-500">{item.hint}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={isRunning}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                {isRunning ? 'Simulating...' : 'Start Simulation'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-4 py-2.5 text-sm font-medium text-navy-700 transition-colors hover:bg-surface-100"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </form>
        </Card>

        {/* Right: Processing Animation */}
        <div className="xl:col-span-7">
          <ProcessingAnimationCard
            isRunning={isRunning}
            steps={steps}
            progressPercent={progressPercent}
            elapsedMs={elapsedMs}
            referenceId={referenceId}
            outcome={outcome}
            resultTransaction={resultTransaction}
          />
        </div>
      </div>
    </div>
  )
}
