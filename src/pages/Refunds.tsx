import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Inbox, RotateCcw } from 'lucide-react'
import type { SimulatedRefund, SimulatedTransaction } from '../types'
import {
  getEligibleTransactionsForRefund,
  getRefundableAmountMinor,
  getRefunds,
  initiateSimulatedRefund,
  validateRefundRequest,
} from '../services/refundService'
import { getTransactions } from '../services/simulationService'
import { formatCurrencyFromMinor } from '../utils/currency'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import LifecycleStatusBadge from '../components/ui/LifecycleStatusBadge'

export default function Refunds() {
  const [searchParams] = useSearchParams()
  const preselectedTxnId = searchParams.get('txn') ?? ''

  const [refreshTick, setRefreshTick] = useState(0)
  const [selectedTxnId, setSelectedTxnId] = useState<string>(preselectedTxnId)
  const [refundType, setRefundType] = useState<'Full' | 'Partial'>('Full')
  const [amountInput, setAmountInput] = useState<string>('')
  const [reason, setReason] = useState<string>('Customer requested cancellation')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successRefund, setSuccessRefund] = useState<SimulatedRefund | null>(null)

  const allTransactions = useMemo(() => {
    void refreshTick
    return getTransactions()
  }, [refreshTick])

  const eligibleTransactions = useMemo(() => {
    void refreshTick
    return getEligibleTransactionsForRefund()
  }, [refreshTick])

  const refunds = useMemo(() => {
    void refreshTick
    return getRefunds()
  }, [refreshTick])

  const selectedTxn: SimulatedTransaction | undefined = useMemo(() => {
    if (!selectedTxnId) return eligibleTransactions[0] ?? allTransactions[0]
    return allTransactions.find((t) => t.id === selectedTxnId)
  }, [selectedTxnId, allTransactions, eligibleTransactions])

  const effectiveAmountInput =
    selectedTxn && refundType === 'Full'
      ? (getRefundableAmountMinor(selectedTxn) / 100).toFixed(2)
      : amountInput

  const handleSubmitRefund = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessRefund(null)

    const parsedAmount = Number(effectiveAmountInput)
    const refundAmountMinor = Number.isFinite(parsedAmount)
      ? Math.round(parsedAmount * 100)
      : 0

    const validationError = validateRefundRequest(selectedTxn, refundAmountMinor)
    if (validationError || !selectedTxn) {
      setErrorMessage(validationError ?? 'Please select a valid transaction.')
      return
    }

    const remaining = getRefundableAmountMinor(selectedTxn)
    const computedType: 'Full' | 'Partial' =
      refundAmountMinor >= remaining ? 'Full' : 'Partial'

    const outcome = initiateSimulatedRefund({
      transactionId: selectedTxn.id,
      refundAmountMinor,
      refundType: computedType,
      reason,
    })

    if (!outcome.success || !outcome.refund) {
      setErrorMessage(outcome.error ?? 'Unable to initiate simulated refund.')
      return
    }

    setSuccessRefund(outcome.refund)
    setRefreshTick((t) => t + 1)
    setRefundType('Full')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <PageHeader
          title="Refund Simulation"
          description="Initiate full or partial simulated refunds on eligible transactions with frontend validation and audit history."
        />
        <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          Simulated Refunds · No Real Money Movement
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Refund Initiation Form */}
        <Card className="p-6 xl:col-span-5">
          <form onSubmit={handleSubmitRefund} className="space-y-4">
            <div className="border-b border-surface-200 pb-3">
              <h2 className="text-base font-semibold text-navy-900">
                Initiate Simulated Refund
              </h2>
              <p className="mt-0.5 text-xs text-navy-500">
                Only settled transactions with remaining balance can be refunded.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs font-medium text-danger-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successRefund && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-success-200 bg-success-50 p-3 text-xs text-success-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
                <div>
                  <p className="font-semibold">
                    Simulated Refund Completed ({successRefund.refundId})
                  </p>
                  <p className="mt-0.5 font-mono text-[11px]">
                    Ref: {successRefund.refundReferenceId} ·{' '}
                    {formatCurrencyFromMinor(
                      successRefund.refundAmountMinor,
                      successRefund.currency
                    )}
                  </p>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="refund-txn"
                className="mb-1.5 block text-xs font-medium text-navy-700"
              >
                Select Simulated Transaction
              </label>
              <select
                id="refund-txn"
                value={selectedTxn?.id ?? ''}
                onChange={(e) => {
                  setSelectedTxnId(e.target.value)
                  setErrorMessage(null)
                }}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
              >
                {allTransactions.map((txn) => {
                  const remaining = getRefundableAmountMinor(txn)
                  return (
                    <option key={txn.id} value={txn.id}>
                      {txn.id} — {txn.merchantName} (
                      {formatCurrencyFromMinor(txn.amountMinor, txn.currency)} ·{' '}
                      {txn.status}
                      {remaining < txn.amountMinor
                        ? `, Rem: ${formatCurrencyFromMinor(remaining, txn.currency)}`
                        : ''}
                      )
                    </option>
                  )
                })}
              </select>
            </div>

            {selectedTxn && (
              <div className="rounded-lg border border-surface-200 bg-surface-100 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-navy-500">Transaction Status</span>
                  <LifecycleStatusBadge status={selectedTxn.status} />
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-navy-500">Original Amount</span>
                  <span className="font-semibold text-navy-900">
                    {formatCurrencyFromMinor(selectedTxn.amountMinor, selectedTxn.currency)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-navy-500">Refundable Balance</span>
                  <span className="font-semibold text-primary-700">
                    {formatCurrencyFromMinor(
                      getRefundableAmountMinor(selectedTxn),
                      selectedTxn.currency
                    )}
                  </span>
                </div>
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-medium text-navy-700">
                Refund Type
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['Full', 'Partial'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setRefundType(type)
                      if (type === 'Full' && selectedTxn) {
                        const remaining = getRefundableAmountMinor(selectedTxn)
                        setAmountInput((remaining / 100).toFixed(2))
                      } else if (type === 'Partial') {
                        setAmountInput('')
                      }
                    }}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      refundType === type
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-surface-300 bg-surface-50 text-navy-700 hover:bg-surface-100'
                    }`}
                  >
                    {type} Refund
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="refund-amount"
                className="mb-1.5 block text-xs font-medium text-navy-700"
              >
                Refund Amount ({selectedTxn?.currency ?? 'INR'})
              </label>
              <input
                id="refund-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={effectiveAmountInput}
                disabled={refundType === 'Full'}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Enter refund amount"
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none disabled:bg-surface-100"
              />
            </div>

            <div>
              <label
                htmlFor="refund-reason"
                className="mb-1.5 block text-xs font-medium text-navy-700"
              >
                Refund Reason
              </label>
              <input
                id="refund-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for simulated refund"
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-sm text-navy-900 focus:border-primary-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
            >
              <RotateCcw className="h-4 w-4" />
              Initiate Simulated Refund
            </button>
          </form>
        </Card>

        {/* Refund History */}
        <Card className="overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-surface-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-navy-900">
                Simulated Refund History
              </h2>
              <p className="text-xs text-navy-500">
                Persisted in browser localStorage ({refunds.length} record
                {refunds.length === 1 ? '' : 's'})
              </p>
            </div>
          </div>

          {refunds.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <Inbox className="h-10 w-10 text-navy-300" />
              <p className="mt-3 text-sm font-semibold text-navy-900">
                No simulated refunds yet
              </p>
              <p className="mt-1 text-xs text-navy-500">
                Select an eligible transaction on the left to simulate a refund.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-surface-300 bg-surface-100 font-semibold text-navy-600">
                      <th className="px-4 py-3">Refund ID</th>
                      <th className="px-4 py-3">Transaction</th>
                      <th className="px-4 py-3">Merchant</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {refunds.map((r) => (
                      <tr key={r.refundId} className="hover:bg-surface-100">
                        <td className="px-4 py-3">
                          <div className="font-mono font-semibold text-navy-900">
                            {r.refundId}
                          </div>
                          <div className="font-mono text-[11px] text-navy-400">
                            {r.refundReferenceId}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-navy-700">
                          {r.transactionId}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-navy-800">
                            {r.merchantName}
                          </div>
                          <div className="max-w-[180px] truncate text-[11px] text-navy-500">
                            {r.reason}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-navy-900">
                          {formatCurrencyFromMinor(r.refundAmountMinor, r.currency)}
                        </td>
                        <td className="px-4 py-3 text-navy-700">{r.refundType}</td>
                        <td className="px-4 py-3">
                          <LifecycleStatusBadge status={r.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-surface-200 md:hidden">
                {refunds.map((r) => (
                  <div key={r.refundId} className="space-y-1.5 p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-navy-900">
                        {r.refundId}
                      </span>
                      <LifecycleStatusBadge status={r.status} />
                    </div>
                    <div className="flex items-center justify-between text-navy-700">
                      <span>{r.merchantName}</span>
                      <span className="font-semibold text-navy-900">
                        {formatCurrencyFromMinor(r.refundAmountMinor, r.currency)} (
                        {r.refundType})
                      </span>
                    </div>
                    <p className="text-[11px] text-navy-500">
                      Txn: <span className="font-mono">{r.transactionId}</span> · {r.reason}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
