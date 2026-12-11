import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  ProcessingStepState,
  SimulatedTransaction,
  SimulationOutcome,
} from '../../types'
import { cn } from '../../utils/cn'
import { formatCurrencyFromMinor } from '../../utils/currency'
import Card from '../ui/Card'
import LifecycleStatusBadge from '../ui/LifecycleStatusBadge'

interface ProcessingAnimationCardProps {
  isRunning: boolean
  steps: ProcessingStepState[]
  progressPercent: number
  elapsedMs: number
  referenceId: string
  outcome: SimulationOutcome
  resultTransaction: SimulatedTransaction | null
}

function StepIcon({ status }: { status: ProcessingStepState['status'] }) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="h-5 w-5 text-success-600" />
    case 'failed':
      return <XCircle className="h-5 w-5 text-danger-600" />
    case 'pending':
      return <Clock className="h-5 w-5 text-warning-600" />
    case 'active':
      return <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
    default:
      return (
        <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-surface-300 bg-surface-50" />
      )
  }
}

export default function ProcessingAnimationCard({
  isRunning,
  steps,
  progressPercent,
  elapsedMs,
  referenceId,
  outcome,
  resultTransaction,
}: ProcessingAnimationCardProps) {
  const activeStep = steps.find((s) => s.status === 'active')
  const isComplete = !isRunning && resultTransaction !== null

  return (
    <Card className="flex flex-col gap-5 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-navy-900">
              Orchestration Processing Pipeline
            </h2>
            <span className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-700">
              Simulated
            </span>
          </div>
          <p className="mt-1 text-xs text-navy-500">
            Reference ID:{' '}
            <span className="font-mono font-medium text-navy-800">{referenceId}</span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium text-navy-500">Processing Duration</p>
          <p className="font-mono text-sm font-semibold text-navy-900">
            {resultTransaction ? `${resultTransaction.processingDurationMs} ms` : `${elapsedMs} ms`}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-navy-700">
            {isRunning && activeStep
              ? `Current Stage: ${activeStep.label}`
              : isComplete
                ? `Completed: ${resultTransaction.status}`
                : 'Ready to simulate payment'}
          </span>
          <span className="font-mono font-semibold text-navy-700">{progressPercent}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-200">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300 ease-out',
              isComplete && (outcome === 'Failure' || outcome === 'Timeout')
                ? 'bg-danger-500'
                : isComplete && outcome === 'Pending'
                  ? 'bg-warning-500'
                  : isComplete
                    ? 'bg-success-500'
                    : 'bg-primary-600'
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 6 Processing Steps */}
      <ol className="space-y-3" aria-label="Transaction processing steps">
        {steps.map((step, index) => (
          <li
            key={step.key}
            className={cn(
              'flex items-start gap-3 rounded-lg border px-3.5 py-2.5 transition-colors duration-200',
              step.status === 'active'
                ? 'border-primary-200 bg-primary-50/60'
                : step.status === 'completed'
                  ? 'border-success-100 bg-success-50/40'
                  : step.status === 'failed'
                    ? 'border-danger-100 bg-danger-50/50'
                    : step.status === 'pending'
                      ? 'border-warning-100 bg-warning-50/50'
                      : 'border-surface-200 bg-surface-50'
            )}
          >
            <div className="mt-0.5 shrink-0">
              <StepIcon status={step.status} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-navy-900">
                  {index + 1}. {step.label}
                </p>
                {step.durationMs !== undefined && (
                  <span className="font-mono text-xs text-navy-500">
                    {step.durationMs} ms
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-navy-500">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* Final Result Summary */}
      {isComplete && resultTransaction && (
        <div
          className={cn(
            'rounded-xl border p-4',
            resultTransaction.statusCategory === 'success'
              ? 'border-success-200 bg-success-50/60'
              : resultTransaction.statusCategory === 'pending'
                ? 'border-warning-200 bg-warning-50/60'
                : 'border-danger-200 bg-danger-50/60'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {resultTransaction.statusCategory === 'success' ? (
                <ShieldCheck className="h-5 w-5 text-success-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-danger-600" />
              )}
              <span className="text-sm font-semibold text-navy-900">
                Simulation Result (Saved to Local Ledger)
              </span>
            </div>
            <LifecycleStatusBadge status={resultTransaction.status} size="md" />
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-navy-500">Transaction ID</dt>
              <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                {resultTransaction.id}
              </dd>
            </div>
            <div>
              <dt className="text-navy-500">Amount</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">
                {formatCurrencyFromMinor(
                  resultTransaction.amountMinor,
                  resultTransaction.currency
                )}
              </dd>
            </div>
            <div>
              <dt className="text-navy-500">Selected Gateway</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">
                {resultTransaction.gateway}
              </dd>
            </div>
            <div>
              <dt className="text-navy-500">Response Code</dt>
              <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                {resultTransaction.gatewayResponseCode}
              </dd>
            </div>
          </dl>

          {resultTransaction.failureReason && (
            <p className="mt-2.5 text-xs text-danger-700">
              Reason: {resultTransaction.failureReason}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-navy-800"
            >
              View in Transactions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {resultTransaction.status === 'Payment Successful' && (
              <Link
                to="/refunds"
                className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 text-xs font-medium text-navy-700 transition-colors hover:bg-surface-100"
              >
                Simulate Refund
              </Link>
            )}
          </div>
        </div>
      )}
    </Card>
  )
}
