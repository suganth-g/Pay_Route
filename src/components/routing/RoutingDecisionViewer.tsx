import { ArrowRight, CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CurrencyCode, RoutingDecisionResult } from '../../types'
import { formatCurrencyFromMinor } from '../../utils/currency'

interface RoutingDecisionViewerProps {
  decision: RoutingDecisionResult
  currency?: CurrencyCode
}

export default function RoutingDecisionViewer({
  decision,
  currency = 'INR',
}: RoutingDecisionViewerProps) {
  return (
    <div className="space-y-5 text-xs">
      {/* Header Summary */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-surface-200 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-navy-900">
            Routing Decision Explanation
          </h2>
          <p className="mt-0.5 text-navy-600">{decision.explanation}</p>
        </div>
        <span
          className={`rounded-full border px-3 py-1 font-semibold ${
            decision.finalStatus === 'Payment Successful'
              ? 'border-success-200 bg-success-50 text-success-700'
              : 'border-danger-200 bg-danger-50 text-danger-700'
          }`}
        >
          {decision.finalStatus}
        </span>
      </div>

      {/* Metrics Strip */}
      <dl className="grid grid-cols-2 gap-3 rounded-xl border border-surface-200 bg-surface-100 p-4 sm:grid-cols-5">
        <div>
          <dt className="text-navy-500">Strategy Used</dt>
          <dd className="mt-0.5 font-semibold text-navy-900">
            {decision.strategyUsed}
          </dd>
        </div>
        <div>
          <dt className="text-navy-500">Original → Final</dt>
          <dd className="mt-0.5 font-semibold text-primary-700">
            {decision.originalGatewayName ?? 'None'} →{' '}
            {decision.finalGatewayName ?? 'None'}
          </dd>
        </div>
        <div>
          <dt className="text-navy-500">Retries</dt>
          <dd className="mt-0.5 font-mono font-semibold text-navy-900">
            {decision.retryCount}
          </dd>
        </div>
        <div>
          <dt className="text-navy-500">Response Time</dt>
          <dd className="mt-0.5 font-mono font-semibold text-navy-900">
            {decision.responseTimeMs} ms
          </dd>
        </div>
        <div>
          <dt className="text-navy-500">Estimated Fee</dt>
          <dd className="mt-0.5 font-semibold text-navy-900">
            {formatCurrencyFromMinor(decision.processingFeeMinor, currency)}
          </dd>
        </div>
      </dl>

      {/* Gateway Scoring Table */}
      {decision.gatewayScores.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold text-navy-800">
            Eligible Gateway Scores ({decision.gatewayScores.length})
          </h3>
          <div className="overflow-x-auto rounded-lg border border-surface-200">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-100 text-[11px] font-semibold text-navy-600">
                  <th className="px-3 py-2">Gateway</th>
                  <th className="px-3 py-2">Score</th>
                  <th className="px-3 py-2">Metrics</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-200">
                {decision.gatewayScores
                  .slice()
                  .sort((a, b) => b.score - a.score)
                  .map((gs) => (
                    <tr
                      key={gs.gatewayId}
                      className={
                        gs.gatewayName === decision.finalGatewayName
                          ? 'bg-primary-50/40'
                          : ''
                      }
                    >
                      <td className="px-3 py-2 font-semibold text-navy-900">
                        {gs.gatewayName}
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-primary-700">
                        {gs.score}
                      </td>
                      <td className="px-3 py-2 text-navy-600">{gs.reason}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rule Evaluation Trace */}
      {decision.matchedRules.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold text-navy-800">
            Rule Evaluation ({decision.matchedRules.length})
          </h3>
          <div className="space-y-1.5">
            {decision.matchedRules.map((rule) => (
              <div
                key={rule.ruleId}
                className="flex items-center justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2"
              >
                <div>
                  <span className="font-mono font-bold text-navy-600">
                    P{rule.priority}
                  </span>{' '}
                  <span className="font-semibold text-navy-900">
                    {rule.ruleName}
                  </span>
                  <span className="ml-2 text-navy-500">{rule.reason}</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    rule.matched
                      ? 'bg-success-50 text-success-700'
                      : 'bg-surface-200 text-navy-600'
                  }`}
                >
                  {rule.matched ? 'Matched' : 'Skipped'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Execution Timeline */}
      <div>
        <h3 className="mb-2 font-semibold text-navy-800">
          Routing Execution Timeline
        </h3>
        <ol className="space-y-2">
          {decision.executionTimeline.map((step, i) => (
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
      {decision.rejectedGateways.length > 0 && (
        <div>
          <h3 className="mb-1.5 font-semibold text-navy-800">
            Rejected Gateways ({decision.rejectedGateways.length})
          </h3>
          <ul className="space-y-1 text-navy-600">
            {decision.rejectedGateways.map((rg, idx) => (
              <li key={`${rg.gatewayName}-${idx}`}>
                <strong>{rg.gatewayName}:</strong> {rg.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 font-semibold text-white hover:bg-navy-800"
        >
          View in Transactions
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          to="/routing/history"
          className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 font-semibold text-navy-700 hover:bg-surface-100"
        >
          Routing History
        </Link>
      </div>
    </div>
  )
}
