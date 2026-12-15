import { AlertTriangle, RotateCcw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { SimulatedTransaction } from '../../types'
import { formatCurrencyFromMinor } from '../../utils/currency'
import {
  getRefundableAmountMinor,
  isTransactionEligibleForRefund,
} from '../../services/refundService'
import LifecycleStatusBadge from '../ui/LifecycleStatusBadge'
import TransactionJourneyTimeline from './TransactionJourneyTimeline'

interface TransactionDetailsDrawerProps {
  transaction: SimulatedTransaction | null
  onClose: () => void
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Pending settlement'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

export default function TransactionDetailsDrawer({
  transaction,
  onClose,
}: TransactionDetailsDrawerProps) {
  if (!transaction) return null

  const refundableMinor = getRefundableAmountMinor(transaction)
  const canRefund = isTransactionEligibleForRefund(transaction)

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-navy-900/30 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Transaction details for ${transaction.id}`}
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-surface-50 shadow-modal">
        {/* Drawer Header */}
        <div className="flex items-start justify-between border-b border-surface-300 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-base font-bold text-navy-900">
                {transaction.id}
              </h2>
              <span className="rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary-700">
                Simulated
              </span>
            </div>
            <p className="mt-0.5 font-mono text-xs text-navy-500">
              Ref: {transaction.referenceId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-surface-200 hover:text-navy-800"
            aria-label="Close transaction details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Status & Amount Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-300 bg-surface-100 p-4">
            <div>
              <p className="text-xs font-medium text-navy-500">Simulated Amount</p>
              <p className="mt-0.5 text-2xl font-bold text-navy-900">
                {formatCurrencyFromMinor(transaction.amountMinor, transaction.currency)}
              </p>
              {transaction.refundedAmountMinor > 0 && (
                <p className="mt-0.5 text-xs text-purple-700">
                  Refunded:{' '}
                  {formatCurrencyFromMinor(
                    transaction.refundedAmountMinor,
                    transaction.currency
                  )}{' '}
                  (Remaining:{' '}
                  {formatCurrencyFromMinor(refundableMinor, transaction.currency)})
                </p>
              )}
            </div>
            <LifecycleStatusBadge status={transaction.status} size="md" />
          </div>

          {/* Failure Reason Banner */}
          {transaction.failureReason && (
            <div className="flex items-start gap-2.5 rounded-xl border border-danger-200 bg-danger-50 p-3.5 text-xs text-danger-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" />
              <div>
                <p className="font-semibold">Failure / Timeout Reason</p>
                <p className="mt-0.5">{transaction.failureReason}</p>
              </div>
            </div>
          )}

          {/* Metadata Grid */}
          <div className="rounded-xl border border-surface-300 bg-surface-50 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-navy-500">
              Transaction Metadata
            </h3>
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-navy-500">Merchant</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">
                  {transaction.merchantName} ({transaction.merchantId})
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Payment Method</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">
                  {transaction.paymentMethod}
                </dd>
                <dd className="text-[11px] text-navy-500">
                  {transaction.methodMetadataLabel}
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Selected Gateway</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">
                  {transaction.gateway}
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Gateway Response Code</dt>
                <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                  {transaction.gatewayResponseCode}
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Created Timestamp</dt>
                <dd className="mt-0.5 font-medium text-navy-800">
                  {formatDateTime(transaction.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Completed Timestamp</dt>
                <dd className="mt-0.5 font-medium text-navy-800">
                  {formatDateTime(transaction.completedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Processing Duration</dt>
                <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                  {transaction.processingDurationMs} ms
                </dd>
              </div>
              <div>
                <dt className="text-navy-500">Currency</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">
                  {transaction.currency}
                </dd>
              </div>
            </dl>
          </div>

          {/* Phase 5 Orchestration & Routing Metadata (when present) */}
          {(transaction.routingStrategy ||
            transaction.originalGateway ||
            transaction.finalGateway) && (
            <div className="rounded-xl border border-primary-200 bg-primary-50/40 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary-700">
                Intelligent Routing & Failover Details
              </h3>
              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                {transaction.routingStrategy && (
                  <div>
                    <dt className="text-navy-500">Routing Strategy</dt>
                    <dd className="mt-0.5 font-semibold text-navy-900">
                      {transaction.routingStrategy}
                    </dd>
                  </div>
                )}
                {transaction.originalGateway && (
                  <div>
                    <dt className="text-navy-500">Original → Final Gateway</dt>
                    <dd className="mt-0.5 font-semibold text-navy-900">
                      {transaction.originalGateway} →{' '}
                      {transaction.finalGateway ?? transaction.gateway}
                    </dd>
                  </div>
                )}
                {transaction.retryCount !== undefined && (
                  <div>
                    <dt className="text-navy-500">Retry Count</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                      {transaction.retryCount}
                    </dd>
                  </div>
                )}
                {transaction.processingFeeMinor !== undefined && (
                  <div>
                    <dt className="text-navy-500">Processing Fee</dt>
                    <dd className="mt-0.5 font-semibold text-navy-900">
                      {formatCurrencyFromMinor(
                        transaction.processingFeeMinor,
                        transaction.currency
                      )}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Visual Transaction Journey Timeline */}
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-navy-500">
              Payment Lifecycle Journey
            </h3>
            <TransactionJourneyTimeline events={transaction.lifecycleTimeline} />
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-surface-300 bg-surface-100 px-6 py-3.5">
          {canRefund ? (
            <Link
              to={`/refunds?txn=${encodeURIComponent(transaction.id)}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Initiate Simulated Refund
            </Link>
          ) : (
            <span className="text-xs text-navy-500">
              Refunds available for settled transactions with remaining balance.
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-surface-300 bg-surface-50 px-4 py-2 text-xs font-medium text-navy-700 transition-colors hover:bg-surface-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
