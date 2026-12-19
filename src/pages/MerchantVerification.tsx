import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  FileText,
  HelpCircle,
  Inbox,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  ensureVerificationRecord,
  getPendingVerificationMerchants,
  reviewMerchantApplication,
  updateVerificationChecklist,
} from '../services/merchantVerificationService'
import { getMerchants } from '../services/merchantService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import MerchantStatusBadge from '../components/merchants/MerchantStatusBadge'

export default function MerchantVerification() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [selectedId, setSelectedId] = useState<string>('')
  const [comments, setComments] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const pendingList = useMemo(() => {
    void refreshTick
    return getPendingVerificationMerchants()
  }, [refreshTick])

  const allMerchants = useMemo(() => {
    void refreshTick
    return getMerchants()
  }, [refreshTick])

  const activeMerchant = useMemo(() => {
    if (selectedId) {
      return allMerchants.find((m) => m.merchantId === selectedId)
    }
    return pendingList[0] ?? allMerchants[0]
  }, [selectedId, pendingList, allMerchants])

  const verification = activeMerchant
    ? ensureVerificationRecord(activeMerchant)
    : null

  const handleDecision = (
    decision: 'Approve' | 'Reject' | 'Request Info'
  ) => {
    if (!activeMerchant) return
    setError(null)
    setFeedback(null)
    const res = reviewMerchantApplication({
      merchantId: activeMerchant.merchantId,
      decision,
      comments,
      checklist: verification?.checklist,
    })
    if (!res.success) {
      setError(res.error ?? 'Unable to save review decision.')
      return
    }
    setComments('')
    setFeedback(`Simulated decision "${decision}" recorded for ${activeMerchant.merchantName}.`)
    setRefreshTick((t) => t + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <PageHeader
          title="Merchant Verification & Approval"
          description="Review simulated merchant applications, check submitted placeholder documents, and approve or reject onboarding."
        />
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Simulated Verification Only (Not Legal KYC)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Queue List */}
        <Card className="p-4 xl:col-span-4">
          <h2 className="mb-3 text-sm font-semibold text-navy-900">
            Applications Queue ({pendingList.length} pending/review)
          </h2>
          {allMerchants.length === 0 ? (
            <div className="py-10 text-center text-xs text-navy-500">
              <Inbox className="mx-auto mb-2 h-8 w-8 text-navy-300" />
              No merchant applications found.
            </div>
          ) : (
            <div className="space-y-2">
              {allMerchants.map((m) => (
                <button
                  key={m.merchantId}
                  type="button"
                  onClick={() => {
                    setSelectedId(m.merchantId)
                    setError(null)
                    setFeedback(null)
                  }}
                  className={`flex w-full items-start justify-between gap-2 rounded-lg border p-3 text-left text-xs transition-colors ${
                    activeMerchant?.merchantId === m.merchantId
                      ? 'border-primary-500 bg-primary-50/60'
                      : 'border-surface-200 bg-surface-50 hover:bg-surface-100'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-navy-900">{m.merchantName}</p>
                    <p className="font-mono text-[11px] text-navy-500">
                      {m.merchantId} · {m.businessCategory}
                    </p>
                  </div>
                  <MerchantStatusBadge status={m.status} />
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Document Review & Actions */}
        <Card className="p-6 xl:col-span-8">
          {!activeMerchant || !verification ? (
            <p className="text-xs text-navy-500">Select a merchant to review.</p>
          ) : (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-200 pb-4">
                <div>
                  <h2 className="text-base font-bold text-navy-900">
                    {activeMerchant.merchantName}
                  </h2>
                  <p className="text-navy-500">
                    {activeMerchant.merchantId} · {activeMerchant.email}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <MerchantStatusBadge status={activeMerchant.status} />
                  <Link
                    to={`/merchants/${activeMerchant.merchantId}`}
                    className="rounded-md border border-surface-300 px-2.5 py-1 font-medium text-navy-700 hover:bg-surface-100"
                  >
                    Open Profile
                  </Link>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-danger-200 bg-danger-50 p-3 font-medium text-danger-700"
                >
                  {error}
                </div>
              )}
              {feedback && (
                <div
                  role="status"
                  className="rounded-lg border border-success-200 bg-success-50 p-3 font-medium text-success-800"
                >
                  {feedback}
                </div>
              )}

              {/* Documents */}
              <div>
                <h3 className="mb-2 font-semibold uppercase tracking-wider text-navy-500">
                  Simulated Verification Documents
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {verification.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-lg border border-surface-200 bg-surface-50 p-3"
                    >
                      <div className="flex items-center gap-2 font-semibold text-navy-900">
                        <FileText className="h-4 w-4 text-primary-600" />
                        <span>{doc.docType}</span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[11px] text-navy-500">
                        {doc.fileName}
                      </p>
                      <span className="mt-2 inline-block rounded-full bg-surface-200 px-2 py-0.5 text-[10px] font-semibold text-navy-700">
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Checklist */}
              <div>
                <h3 className="mb-2 font-semibold uppercase tracking-wider text-navy-500">
                  Verification Checklist
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      ['businessRegistrationVerified', 'Business registration checked'],
                      ['taxIdVerified', 'Tax identification verified'],
                      ['addressProofVerified', 'Business address proof checked'],
                      ['websiteChecked', 'Merchant website inspected'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 p-2.5"
                    >
                      <input
                        type="checkbox"
                        checked={verification.checklist[key]}
                        onChange={(e) => {
                          updateVerificationChecklist(activeMerchant.merchantId, {
                            ...verification.checklist,
                            [key]: e.target.checked,
                          })
                          setRefreshTick((t) => t + 1)
                        }}
                        className="h-4 w-4 rounded border-surface-300"
                      />
                      <span className="font-medium text-navy-800">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Review Comments & Decisions */}
              <div className="space-y-3 border-t border-surface-200 pt-4">
                <label className="block font-medium text-navy-700">
                  Reviewer Comments (required for Reject or Request Info)
                </label>
                <textarea
                  rows={2}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Enter simulated verification notes..."
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecision('Approve')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-success-600 px-4 py-2 font-semibold text-white hover:bg-success-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Application
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Request Info')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-warning-600 px-4 py-2 font-semibold text-white hover:bg-warning-700"
                  >
                    <HelpCircle className="h-4 w-4" />
                    Request Additional Info
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Reject')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-danger-600 px-4 py-2 font-semibold text-white hover:bg-danger-700"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Application
                  </button>
                </div>
              </div>

              {/* Verification History */}
              {verification.history.length > 0 && (
                <div className="border-t border-surface-200 pt-4">
                  <h3 className="mb-2 font-semibold uppercase tracking-wider text-navy-500">
                    Verification History
                  </h3>
                  <div className="space-y-2">
                    {verification.history.map((h) => (
                      <div
                        key={h.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 p-2.5"
                      >
                        <div>
                          <span className="font-semibold text-navy-900">
                            {h.action}
                          </span>{' '}
                          by <span className="text-navy-700">{h.actor}</span>
                          <p className="text-navy-600">{h.comment}</p>
                        </div>
                        <span className="font-mono text-[11px] text-navy-400">
                          {new Date(h.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
