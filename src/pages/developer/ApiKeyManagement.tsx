import { useMemo, useRef, useState } from 'react'
import { Copy, KeyRound, Plus, RefreshCw, ShieldOff, Trash2 } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import {
  ApiKeyStatusBadge,
  EnvironmentBadge,
} from '../../components/developer/DeveloperBadges'
import type { ApiKey, ApiKeyStatus, DevEnvironment } from '../../types/developer'
import {
  createApiKey,
  deleteApiKey,
  getApiKeys,
  regenerateApiKey,
  revokeApiKey,
} from '../../services/developerApiKeyService'
import { DEMO_MERCHANTS } from '../../data/reconciliationMockData'

export default function ApiKeyManagement() {
  const [keys, setKeys] = useState<ApiKey[]>(() => getApiKeys())
  const [statusFilter, setStatusFilter] = useState<ApiKeyStatus | 'ALL'>('ALL')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [environment, setEnvironment] = useState<DevEnvironment>('test')
  const [merchantId, setMerchantId] = useState<string>(DEMO_MERCHANTS[0].merchantId)
  const [expiresAt, setExpiresAt] = useState('2027-12-31')
  const [revealedKey, setRevealedKey] = useState<string | null>(null)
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

  const filtered = useMemo(
    () =>
      keys.filter((k) => (statusFilter === 'ALL' ? true : k.status === statusFilter)),
    [keys, statusFilter]
  )

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      addToast(`${label} copied to clipboard.`, 'success')
    } catch {
      addToast('Clipboard unavailable in this browser context.', 'warning')
    }
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const merchant = DEMO_MERCHANTS.find((m) => m.merchantId === merchantId)
    const res = createApiKey({
      name,
      description,
      environment,
      merchantId,
      merchantName: merchant?.merchantName ?? merchantId,
      expiresAt: expiresAt || null,
    })
    if (!res.success) {
      addToast(res.error ?? 'Could not generate API key.', 'warning')
      return
    }
    setKeys(getApiKeys())
    setRevealedKey(res.revealOnceValue ?? null)
    setName('')
    setDescription('')
    addToast('Simulated API key generated. Copy it now before dismissing.', 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Key Management (Simulated)"
        description="Generate, mask, copy, revoke, and regenerate placeholder API keys. Never use frontend storage for real production secrets."
      />

      <DeveloperSubNav />

      {revealedKey && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-200 bg-warning-50 p-4 text-xs">
          <div>
            <p className="font-bold text-warning-800">
              One-Time Simulated Key Preview (masked after closing)
            </p>
            <code className="mt-1 block font-mono text-sm font-semibold text-navy-900">
              {revealedKey}
            </code>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => copyText(revealedKey, 'Simulated API key')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-warning-600 px-3 py-1.5 font-semibold text-white hover:bg-warning-700"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Key
            </button>
            <button
              type="button"
              onClick={() => setRevealedKey(null)}
              className="rounded-lg border border-warning-300 bg-surface-50 px-3 py-1.5 font-semibold text-warning-800"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <Card>
        <h2 className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
          <KeyRound className="h-4 w-4 text-primary-600" />
          Generate Simulated API Key
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Key Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mobile App Sandbox"
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Environment</span>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as DevEnvironment)}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            >
              <option value="test">Test Sandbox</option>
              <option value="live_placeholder">Live Placeholder</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Merchant</span>
            <select
              value={merchantId}
              onChange={(e) => setMerchantId(e.target.value)}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            >
              {DEMO_MERCHANTS.map((m) => (
                <option key={m.merchantId} value={m.merchantId}>
                  {m.merchantName}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-navy-600">Expires On</span>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Generate
          </button>
          <label className="space-y-1 text-xs sm:col-span-2 lg:col-span-5">
            <span className="font-medium text-navy-600">Description</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description of what this simulated key is used for..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            />
          </label>
        </form>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-navy-900">
            API Keys ({filtered.length})
          </h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ApiKeyStatus | 'ALL')}
            className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Revoked">Revoked</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-3 font-semibold">Name / ID</th>
                <th className="pb-2.5 pr-3 font-semibold">Masked Key</th>
                <th className="pb-2.5 pr-3 font-semibold">Environment</th>
                <th className="pb-2.5 pr-3 font-semibold">Merchant</th>
                <th className="pb-2.5 pr-3 font-semibold">Created</th>
                <th className="pb-2.5 pr-3 font-semibold">Expires</th>
                <th className="pb-2.5 pr-3 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {filtered.map((k) => (
                <tr key={k.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-navy-900">{k.name}</p>
                    <p className="font-mono text-[11px] text-navy-500">{k.id}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-navy-700">{k.maskedValue}</td>
                  <td className="py-3 pr-3"><EnvironmentBadge env={k.environment} /></td>
                  <td className="py-3 pr-3 text-navy-700">{k.merchantName}</td>
                  <td className="py-3 pr-3 text-navy-500">{k.createdAt.slice(0, 10)}</td>
                  <td className="py-3 pr-3 text-navy-500">{k.expiresAt ?? 'Never'}</td>
                  <td className="py-3 pr-3"><ApiKeyStatusBadge status={k.status} /></td>
                  <td className="py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => copyText(k.maskedValue, 'Masked key')}
                        className="rounded p-1.5 text-navy-500 hover:bg-surface-200"
                        title="Copy masked value"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = regenerateApiKey(k.id)
                          if (res) {
                            setKeys(getApiKeys())
                            setRevealedKey(res.revealOnceValue)
                            addToast(`Regenerated "${k.name}".`, 'info')
                          }
                        }}
                        className="rounded p-1.5 text-primary-600 hover:bg-primary-50"
                        title="Regenerate key"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      {k.status === 'Active' && (
                        <button
                          type="button"
                          onClick={() => {
                            revokeApiKey(k.id)
                            setKeys(getApiKeys())
                            addToast(`Revoked "${k.name}".`, 'warning')
                          }}
                          className="rounded p-1.5 text-warning-600 hover:bg-warning-50"
                          title="Revoke key"
                        >
                          <ShieldOff className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          deleteApiKey(k.id)
                          setKeys(getApiKeys())
                          addToast(`Deleted "${k.name}".`, 'info')
                        }}
                        className="rounded p-1.5 text-danger-600 hover:bg-danger-50"
                        title="Delete key"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
