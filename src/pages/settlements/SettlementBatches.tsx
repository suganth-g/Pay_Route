import { useRef, useState } from 'react'
import { CheckCircle2, Play, Plus, RotateCcw, XCircle } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import SettlementSubNav from '../../components/settlements/SettlementSubNav'
import { BatchStatusBadge } from '../../components/financial/FinancialBadges'
import type { SettlementBatch } from '../../types/settlement'
import {
  cancelSettlementBatch,
  createSettlementBatch,
  getSettlementBatches,
  processSettlementBatch,
  validateSettlementBatch,
} from '../../services/settlementBatchService'
import { getSettlements } from '../../services/settlementService'
import { formatCurrencyFromMinor } from '../../utils/currency'

export default function SettlementBatches() {
  const [batches, setBatches] = useState<SettlementBatch[]>(() =>
    getSettlementBatches()
  )
  const settlements = getSettlements()
  const [name, setName] = useState('')
  const [groupBy, setGroupBy] = useState<SettlementBatch['groupBy']>('merchant')
  const [groupValue, setGroupValue] = useState('Apex Retail India')
  const [scheduledDate, setScheduledDate] = useState('2026-12-30')
  const [selectedTxIds, setSelectedTxIds] = useState<string[]>([])
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastSeqRef = useRef(0)

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    toastSeqRef.current += 1
    const id = toastSeqRef.current
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const toggleTx = (txId: string) => {
    setSelectedTxIds((prev) =>
      prev.includes(txId) ? prev.filter((x) => x !== txId) : [...prev, txId]
    )
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const res = createSettlementBatch({
      name,
      groupBy,
      groupValue,
      scheduledDate,
      currency: 'INR',
      transactionIds: selectedTxIds,
    })
    if (!res.success) {
      addToast(res.error ?? 'Could not create batch.', 'warning')
      return
    }
    setBatches(getSettlementBatches())
    setName('')
    setSelectedTxIds([])
    addToast(`Created draft batch ${res.batch?.id}.`, 'success')
  }

  const handleValidate = (id: string) => {
    const updated = validateSettlementBatch(id)
    if (!updated) return
    setBatches(getSettlementBatches())
    addToast(
      updated.status === 'Ready'
        ? `${id} validated and Ready.`
        : `${id} has ${updated.validationErrors.length} validation warning(s).`,
      updated.status === 'Ready' ? 'success' : 'warning'
    )
  }

  const handleProcess = (id: string, fail = false) => {
    const updated = processSettlementBatch(id, { simulateFailure: fail })
    if (!updated) return
    setBatches(getSettlementBatches())
    addToast(
      `Batch ${id} processed: ${updated.status}.`,
      fail ? 'warning' : 'success'
    )
  }

  const handleCancel = (id: string) => {
    const res = cancelSettlementBatch(id)
    if (!res.success) {
      addToast(res.error ?? 'Cannot cancel batch.', 'warning')
      return
    }
    setBatches(getSettlementBatches())
    addToast(`Cancelled batch ${id}.`, 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settlement Batch Management"
        description="Group eligible transactions into simulated settlement batches, validate, process, retry, or cancel."
      />

      <SettlementSubNav />

      <Card>
        <h2 className="mb-4 text-sm font-semibold text-navy-900">
          Create Settlement Batch (Simulated)
        </h2>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Batch Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. End-of-Month INR Batch"
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Group By</span>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as SettlementBatch['groupBy'])}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              >
                <option value="merchant">Merchant</option>
                <option value="gateway">Gateway</option>
                <option value="date">Settlement Date</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Group Value</span>
              <input
                type="text"
                value={groupValue}
                onChange={(e) => setGroupValue(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Scheduled Date</span>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
              />
            </label>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-navy-700">
              Select Transactions ({selectedTxIds.length} selected)
            </p>
            <div className="flex flex-wrap gap-2">
              {settlements.map((s) => {
                const checked = selectedTxIds.includes(s.transactionId)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleTx(s.transactionId)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      checked
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-surface-300 bg-surface-50 text-navy-600 hover:bg-surface-100'
                    }`}
                  >
                    {s.transactionId} · {s.merchantName} ({formatCurrencyFromMinor(s.netSettlementMinor, s.currency)})
                  </button>
                )
              })}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Create Draft Batch
          </button>
        </form>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-navy-900">
            Batch History ({batches.length})
          </h2>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-navy-600">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
            />
            Simulate transient failure on process
          </label>
        </div>

        <div className="space-y-3">
          {batches.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-surface-200 bg-surface-50 p-4 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary-700">{b.id}</span>
                    <BatchStatusBadge status={b.status} />
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-navy-900">{b.name}</h3>
                  <p className="text-navy-500">
                    Group: {b.groupBy} ({b.groupValue}) · Scheduled: {b.scheduledDate} ·{' '}
                    {b.recordCount} txns: {b.transactionIds.join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-navy-500">Net Batch Total (Simulated)</p>
                  <p className="text-base font-bold text-success-700">
                    {formatCurrencyFromMinor(b.netTotalMinor, b.currency)}
                  </p>
                </div>
              </div>

              {b.validationErrors.length > 0 && (
                <div className="mt-3 rounded-lg border border-warning-200 bg-warning-50 p-2.5 text-[11px] text-warning-800">
                  {b.validationErrors.join(' · ')}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {b.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={() => handleValidate(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-primary-200 bg-primary-50 px-3 py-1.5 font-semibold text-primary-700 hover:bg-primary-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Validate
                  </button>
                )}
                {(b.status === 'Ready' || b.status === 'Draft') && (
                  <button
                    type="button"
                    onClick={() => handleProcess(b.id, simulateFailure)}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 font-semibold text-white hover:bg-primary-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Process Batch
                  </button>
                )}
                {(b.status === 'Failed' || b.status === 'Partially Completed') && (
                  <button
                    type="button"
                    onClick={() => handleProcess(b.id, false)}
                    className="inline-flex items-center gap-1 rounded-lg bg-warning-600 px-3 py-1.5 font-semibold text-white hover:bg-warning-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry Failures
                  </button>
                )}
                {b.status !== 'Completed' && b.status !== 'Cancelled' && (
                  <button
                    type="button"
                    onClick={() => handleCancel(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-surface-300 bg-surface-100 px-3 py-1.5 font-semibold text-navy-700 hover:bg-surface-200"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
