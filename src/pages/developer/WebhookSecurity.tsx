import { useState } from 'react'
import { CheckCircle2, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import {
  generateDemoSigningSecret,
  signPayloadDemo,
  verifySignatureDemo,
} from '../../services/webhookSignatureService'

export default function WebhookSecurity() {
  const [secretObj, setSecretObj] = useState(() => generateDemoSigningSecret())
  const [payload, setPayload] = useState(
    JSON.stringify(
      { event: 'payment.success', transactionId: 'TXN-8001', amountMinor: 1250000, simulated: true },
      null,
      2
    )
  )
  const [timestampSec, setTimestampSec] = useState(() => Math.floor(Date.now() / 1000))
  const [signature, setSignature] = useState('')
  const [verifyInput, setVerifyInput] = useState('')
  const [verifyResult, setVerifyResult] = useState<{
    signatureMatch: boolean
    timestampValid: boolean
    reason: string
  } | null>(null)

  const handleSign = async () => {
    const sig = await signPayloadDemo(payload, timestampSec, secretObj.fullDemoSecret)
    setSignature(sig)
    setVerifyInput(sig)
    setVerifyResult(null)
  }

  const handleVerify = async () => {
    const res = await verifySignatureDemo({
      payload,
      timestampSec,
      secret: secretObj.fullDemoSecret,
      providedSignature: verifyInput,
    })
    setVerifyResult(res)
  }

  const handleSimulateReplay = () => {
    setTimestampSec(Math.floor(Date.now() / 1000) - 900) // 15 min old
    setVerifyResult(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Webhook Security Demonstration"
        description="Interactive HMAC-SHA256 signing, verification, replay-window check, and secret rotation demo."
      />

      <DeveloperSubNav />

      <div className="rounded-xl border border-warning-200 bg-warning-50 px-4 py-2.5 text-xs text-warning-800">
        <strong>Demonstration only:</strong> Never store real merchant signing secrets or run webhook verification exclusively in the browser. Always verify signatures on your backend server.
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-navy-900">1. Demo Signing Secret</h2>
              <p className="font-mono text-xs text-navy-600">{secretObj.masked}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSecretObj(generateDemoSigningSecret())
                setSignature('')
                setVerifyResult(null)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs font-semibold text-navy-700 hover:bg-surface-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Rotate Demo Secret
            </button>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-navy-600">JSON Payload</span>
            <textarea
              rows={6}
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              className="w-full rounded-lg border border-surface-300 bg-navy-900 p-3 font-mono text-xs text-surface-50"
            />
          </label>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex-1 space-y-1 text-xs">
              <span className="font-medium text-navy-600">UNIX Timestamp (seconds)</span>
              <input
                type="number"
                value={timestampSec}
                onChange={(e) => setTimestampSec(Number(e.target.value))}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 font-mono text-xs"
              />
            </label>
            <button
              type="button"
              onClick={handleSimulateReplay}
              className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-2 text-xs font-semibold text-warning-700"
            >
              Simulate Replay (-15m)
            </button>
            <button
              type="button"
              onClick={handleSign}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <ShieldCheck className="h-4 w-4" />
              Sign Payload
            </button>
          </div>

          {signature && (
            <div className="rounded-lg border border-surface-200 bg-surface-100 p-3 text-xs">
              <p className="font-semibold text-navy-700">Generated Signature Preview</p>
              <code className="mt-1 block break-all font-mono text-[11px] text-primary-700">
                {signature}
              </code>
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-sm font-semibold text-navy-900">
            2. Verify Signature & Timestamp Window (±300s)
          </h2>
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-navy-600">Provided Signature Header</span>
            <textarea
              rows={3}
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="Paste signature to verify..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 p-3 font-mono text-xs"
            />
          </label>
          <button
            type="button"
            onClick={handleVerify}
            className="inline-flex items-center gap-1.5 rounded-lg bg-success-600 px-4 py-2 text-xs font-semibold text-white hover:bg-success-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Verify Demo Signature
          </button>

          {verifyResult && (
            <div
              className={`rounded-xl border p-4 text-xs ${
                verifyResult.signatureMatch && verifyResult.timestampValid
                  ? 'border-success-200 bg-success-50 text-success-800'
                  : 'border-danger-200 bg-danger-50 text-danger-800'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {verifyResult.signatureMatch && verifyResult.timestampValid ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <ShieldAlert className="h-4 w-4" />
                )}
                <span>
                  Signature: {verifyResult.signatureMatch ? 'Match' : 'Mismatch'} · Timestamp:{' '}
                  {verifyResult.timestampValid ? 'Valid' : 'Expired / Replay'}
                </span>
              </div>
              <p className="mt-1">{verifyResult.reason}</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
