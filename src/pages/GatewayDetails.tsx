import { useState } from 'react'
import { ArrowLeft, Check, Copy, ShieldCheck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getGatewayById } from '../services/gatewayService'
import Card from '../components/ui/Card'
import {
  CircuitBreakerBadge,
  GatewayStatusBadge,
} from '../components/gateways/GatewayStatusBadge'

export default function GatewayDetails() {
  const { id } = useParams<{ id: string }>()
  const gateway = id ? getGatewayById(id) : undefined
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  const handleCopyMerchantCode = async () => {
    if (!gateway) return
    try {
      await navigator.clipboard.writeText(gateway.merchantCode)
      setCopyStatus('copied')
      window.setTimeout(() => setCopyStatus('idle'), 2000)
    } catch {
      setCopyStatus('error')
      window.setTimeout(() => setCopyStatus('idle'), 2500)
    }
  }

  if (!gateway) {
    return (
      <Card className="p-8 text-center">
        <h2 className="text-base font-semibold text-navy-900">Gateway Not Found</h2>
        <p className="mt-1 text-xs text-navy-500">
          The requested simulated gateway does not exist.
        </p>
        <Link
          to="/gateways"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Gateways
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/gateways"
          className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-surface-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Gateways
        </Link>
        <span className="text-xs text-navy-400">/</span>
        <span className="text-xs font-semibold text-navy-800">{gateway.name}</span>
      </div>

      {/* Enterprise Gateway Profile Header */}
      <div className="rounded-xl border border-navy-800 bg-navy-900 p-6 text-white shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold">{gateway.name}</h1>
              <GatewayStatusBadge status={gateway.status} />
              <CircuitBreakerBadge state={gateway.circuitBreaker} />
            </div>
            <p className="mt-1 text-xs text-navy-200">
              Provider: {gateway.provider} · Simulated Integration
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-navy-700 bg-navy-800 px-3 py-2 text-xs">
            <span className="text-navy-300">Merchant Code:</span>
            <span className="font-mono font-semibold">{gateway.merchantCode}</span>
            <button
              type="button"
              onClick={handleCopyMerchantCode}
              title={copyStatus === 'copied' ? 'Copied' : 'Copy Merchant Code'}
              aria-label="Copy Merchant Code"
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-navy-200 transition-colors hover:bg-navy-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-primary-400"
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success-500" />
                  <span className="text-[11px] font-medium text-success-400">
                    Copied
                  </span>
                </>
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          {copyStatus === 'error' && (
            <p className="text-[11px] text-danger-400" role="alert">
              Clipboard unavailable in this browser context.
            </p>
          )}
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-navy-800 pt-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-navy-300">Total Simulated Txns</dt>
            <dd className="mt-1 text-lg font-bold">
              {gateway.totalTransactions.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-navy-300">Success Rate</dt>
            <dd className="mt-1 text-lg font-bold text-success-500">
              {gateway.successRate}%
            </dd>
          </div>
          <div>
            <dt className="text-navy-300">Average Latency</dt>
            <dd className="mt-1 text-lg font-bold">{gateway.avgLatencyMs} ms</dd>
          </div>
          <div>
            <dt className="text-navy-300">Processing Fee</dt>
            <dd className="mt-1 text-lg font-bold">{gateway.feePercent}%</dd>
          </div>
        </dl>
      </div>

      {/* Configuration & Capabilities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-navy-900">
            Routing & Threshold Configuration
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-navy-500">Priority</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">#{gateway.priority}</dd>
            </div>
            <div>
              <dt className="text-navy-500">Weighted Share</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">
                {gateway.weightPercent}%
              </dd>
            </div>
            <div>
              <dt className="text-navy-500">Timeout Threshold</dt>
              <dd className="mt-0.5 font-mono font-semibold text-navy-900">
                {gateway.timeoutThresholdMs} ms
              </dd>
            </div>
            <div>
              <dt className="text-navy-500">Health Threshold</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">
                {gateway.healthThresholdPercent}%
              </dd>
            </div>
            <div>
              <dt className="text-navy-500">Health Score</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">
                {gateway.healthScore}/100
              </dd>
            </div>
            <div>
              <dt className="text-navy-500">Availability</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">
                {gateway.availabilityPercent}%
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-navy-900">
            Supported Currencies, Methods & Dummy Credentials
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-navy-500">Supported Currencies:</span>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {gateway.supportedCurrencies.map((c) => (
                  <span
                    key={c}
                    className="rounded-md border border-surface-300 bg-surface-100 px-2 py-0.5 font-semibold text-navy-800"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-navy-500">Supported Methods:</span>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {gateway.supportedMethods.map((m) => (
                  <span
                    key={m}
                    className="rounded-md border border-primary-200 bg-primary-50 px-2 py-0.5 font-medium text-primary-700"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-surface-200 bg-surface-100 p-2.5">
              <ShieldCheck className="h-4 w-4 text-primary-600" />
              <span className="font-mono text-[11px] text-navy-700">
                Dummy API Key: {gateway.apiKeyLabel}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
