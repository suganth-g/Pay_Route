import { useState } from 'react'
import { X } from 'lucide-react'
import type {
  CurrencyCode,
  ManagedGateway,
  RoutingRule,
  RoutingStrategy,
  SimulationPaymentMethod,
} from '../../types'
import { getMerchants } from '../../services/merchantService'
import { validateRoutingRule } from '../../utils/routingRuleValidation'

interface RoutingRuleModalProps {
  initialRule?: RoutingRule | null
  gateways: ManagedGateway[]
  onClose: () => void
  onSave: (data: Omit<RoutingRule, 'id' | 'createdAt' | 'updatedAt'>) => void
}

export default function RoutingRuleModal({
  initialRule,
  gateways,
  onClose,
  onSave,
}: RoutingRuleModalProps) {
  const merchants = getMerchants()

  const [name, setName] = useState(initialRule?.name ?? '')
  const [description, setDescription] = useState(initialRule?.description ?? '')
  const [priority, setPriority] = useState(String(initialRule?.priority ?? 1))
  const [enabled, setEnabled] = useState(initialRule?.enabled ?? true)
  const [strategy, setStrategy] = useState<RoutingStrategy>(
    initialRule?.actions.applyStrategy ?? 'Smart'
  )

  // Basic conditions
  const [currency, setCurrency] = useState<CurrencyCode | 'ANY'>(
    initialRule?.conditions.currency ?? 'ANY'
  )
  const [paymentMethod, setPaymentMethod] = useState<SimulationPaymentMethod | 'ANY'>(
    initialRule?.conditions.paymentMethod ?? 'ANY'
  )
  const [targetGatewayId, setTargetGatewayId] = useState(
    initialRule?.actions.targetGatewayId ?? ''
  )

  // Advanced conditions
  const [minAmountInput, setMinAmountInput] = useState(
    initialRule?.conditions.minAmountMinor !== undefined
      ? String(initialRule.conditions.minAmountMinor / 100)
      : ''
  )
  const [maxAmountInput, setMaxAmountInput] = useState(
    initialRule?.conditions.maxAmountMinor !== undefined
      ? String(initialRule.conditions.maxAmountMinor / 100)
      : ''
  )
  const [country, setCountry] = useState(initialRule?.conditions.country ?? 'ANY')
  const [cardNetwork, setCardNetwork] = useState<
    'Visa' | 'Mastercard' | 'RuPay' | 'Amex' | 'ANY'
  >(initialRule?.conditions.cardNetwork ?? 'ANY')
  const [merchantId, setMerchantId] = useState(
    initialRule?.conditions.merchantId ?? 'ANY'
  )

  const [error, setError] = useState<string | null>(null)
  const [isDirty, setIsDirty] = useState(false)
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)

  const markDirty = () => {
    if (!isDirty) setIsDirty(true)
  }

  const handleRequestClose = () => {
    if (isDirty) {
      setShowDiscardConfirm(true)
    } else {
      onClose()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const parsedPriority = Number(priority)
    const minAmountMinor =
      minAmountInput.trim() === ''
        ? undefined
        : Math.round(Number(minAmountInput) * 100)
    const maxAmountMinor =
      maxAmountInput.trim() === ''
        ? undefined
        : Math.round(Number(maxAmountInput) * 100)

    const conditions = {
      currency,
      paymentMethod,
      minAmountMinor,
      maxAmountMinor,
      country,
      cardNetwork,
      merchantId: merchantId.trim() || 'ANY',
      requireHealthyGateway: true,
    }
    const actions = {
      applyStrategy: strategy,
      targetGatewayId: targetGatewayId || undefined,
    }

    const validationError = validateRoutingRule({
      name,
      priority: parsedPriority,
      minAmountInput,
      maxAmountInput,
      conditions,
      actions,
    })

    if (validationError) {
      setError(validationError)
      return
    }

    setError(null)
    onSave({
      name: name.trim(),
      description: description.trim() || 'Custom simulated routing rule',
      enabled,
      priority: parsedPriority,
      conditions,
      actions,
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
            {initialRule ? 'Edit Routing Rule' : 'Create Routing Rule'}
          </h2>
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-navy-400 hover:bg-surface-200 hover:text-navy-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-danger-200 bg-danger-50 p-2.5 text-danger-700"
            >
              {error}
            </div>
          )}

          {/* A. Rule Information */}
          <div className="space-y-3">
            <h3 className="font-semibold uppercase tracking-wider text-navy-500">
              Rule Information
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-medium text-navy-700">
                  Rule Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    markDirty()
                  }}
                  placeholder="e.g. High-Value EUR Rule"
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Priority *
                </label>
                <input
                  type="number"
                  min="1"
                  value={priority}
                  onChange={(e) => {
                    setPriority(e.target.value)
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Routing Strategy
                </label>
                <select
                  value={strategy}
                  onChange={(e) => {
                    setStrategy(e.target.value as RoutingStrategy)
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="Best Performance">Best Performance</option>
                  <option value="Lowest Cost">Lowest Cost</option>
                  <option value="Highest Success Rate">Highest Success Rate</option>
                  <option value="Priority Based">Priority Based</option>
                  <option value="Weighted Distribution">Weighted Distribution</option>
                  <option value="Rule Based">Rule Based</option>
                  <option value="Latency-Based">Latency-Based</option>
                  <option value="Failover">Failover</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input
                  id="rule-enabled-toggle"
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => {
                    setEnabled(e.target.checked)
                    markDirty()
                  }}
                  className="h-4 w-4 rounded border-surface-300"
                />
                <label
                  htmlFor="rule-enabled-toggle"
                  className="font-medium text-navy-800"
                >
                  Rule Enabled
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value)
                  markDirty()
                }}
                placeholder="Describe when this routing rule should match"
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* B. Basic Conditions */}
          <div className="space-y-3 border-t border-surface-200 pt-4">
            <h3 className="font-semibold uppercase tracking-wider text-navy-500">
              Basic Conditions & Target
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value as CurrencyCode | 'ANY')
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="ANY">Any Currency</option>
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => {
                    setPaymentMethod(
                      e.target.value as SimulationPaymentMethod | 'ANY'
                    )
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="ANY">Any Method</option>
                  <option value="UPI">UPI</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Wallet">Wallet</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Target Gateway
                </label>
                <select
                  value={targetGatewayId}
                  onChange={(e) => {
                    setTargetGatewayId(e.target.value)
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="">Use Strategy Selection</option>
                  {gateways.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* C. Advanced Conditions */}
          <div className="space-y-3 border-t border-surface-200 pt-4">
            <h3 className="font-semibold uppercase tracking-wider text-navy-500">
              Advanced Conditions
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Minimum Amount (Major Units)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={minAmountInput}
                  onChange={(e) => {
                    setMinAmountInput(e.target.value)
                    markDirty()
                  }}
                  placeholder="Optional (e.g. 5000)"
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Maximum Amount (Major Units)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={maxAmountInput}
                  onChange={(e) => {
                    setMaxAmountInput(e.target.value)
                    markDirty()
                  }}
                  placeholder="Optional (e.g. 50000)"
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Country
                </label>
                <select
                  value={country}
                  onChange={(e) => {
                    setCountry(e.target.value)
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="ANY">Any Country</option>
                  <option value="IN">India (IN)</option>
                  <option value="US">United States (US)</option>
                  <option value="GB">United Kingdom (GB)</option>
                  <option value="DE">Germany (DE)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Card Network
                </label>
                <select
                  value={cardNetwork}
                  onChange={(e) => {
                    setCardNetwork(
                      e.target.value as
                        | 'Visa'
                        | 'Mastercard'
                        | 'RuPay'
                        | 'Amex'
                        | 'ANY'
                    )
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="ANY">Any Network</option>
                  <option value="Visa">Visa</option>
                  <option value="Mastercard">Mastercard</option>
                  <option value="RuPay">RuPay</option>
                  <option value="Amex">Amex</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Merchant ID
                </label>
                <select
                  value={merchantId}
                  onChange={(e) => {
                    setMerchantId(e.target.value)
                    markDirty()
                  }}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  <option value="ANY">Any Merchant</option>
                  {merchants.map((m) => (
                    <option key={m.merchantId} value={m.merchantId}>
                      {m.merchantId} ({m.merchantName})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-surface-200 pt-4">
            <button
              type="button"
              onClick={handleRequestClose}
              className="rounded-lg border border-surface-300 px-4 py-2 font-medium text-navy-700 hover:bg-surface-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700"
            >
              {initialRule ? 'Save Rule Changes' : 'Create Routing Rule'}
            </button>
          </div>
        </form>

        {showDiscardConfirm && (
          <div className="mt-4 rounded-lg border border-warning-200 bg-warning-50 p-3 text-xs">
            <p className="font-semibold text-warning-800">
              Discard unsaved rule changes?
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded bg-danger-600 px-3 py-1 font-semibold text-white"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="rounded border border-surface-300 bg-surface-50 px-3 py-1 font-medium text-navy-700"
              >
                Keep Editing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
