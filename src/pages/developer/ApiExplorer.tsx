import { useRef, useState } from 'react'
import { Play } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import {
  HttpMethodBadge,
  HttpStatusBadge,
} from '../../components/developer/DeveloperBadges'
import type { ApiResponse } from '../../types/developer'
import { API_ENDPOINTS_CATALOG } from '../../data/developerMockData'
import { executeSimulatedApiRequest } from '../../services/apiSimulationService'
import { getApiKeys } from '../../services/developerApiKeyService'
import { DEMO_MERCHANTS } from '../../data/reconciliationMockData'

export default function ApiExplorer() {
  const [selectedId, setSelectedId] = useState(API_ENDPOINTS_CATALOG[0].id)
  const selected =
    API_ENDPOINTS_CATALOG.find((e) => e.id === selectedId) ?? API_ENDPOINTS_CATALOG[0]
  const [pathInput, setPathInput] = useState(selected.path)
  const [queryText, setQueryText] = useState('')
  const [bodyText, setBodyText] = useState(
    selected.sampleBody ? JSON.stringify(selected.sampleBody, null, 2) : ''
  )
  const [merchantId, setMerchantId] = useState<string>(DEMO_MERCHANTS[0].merchantId)
  const activeKey = getApiKeys({ status: 'Active' })[0]
  const [response, setResponse] = useState<ApiResponse | null>(null)
  const [history, setHistory] = useState<{ label: string; status: number; durationMs: number }[]>([])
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

  const pickEndpoint = (id: string) => {
    setSelectedId(id)
    const ep = API_ENDPOINTS_CATALOG.find((e) => e.id === id)
    if (!ep) return
    setPathInput(ep.path.replace(':id', ep.parameters[0]?.example ?? 'TXN-8001'))
    setBodyText(ep.sampleBody ? JSON.stringify(ep.sampleBody, null, 2) : '')
    setQueryText('')
  }

  const handleSend = () => {
    const query: Record<string, string> = {}
    if (queryText.trim()) {
      for (const pair of queryText.split('&')) {
        const [k, v] = pair.split('=')
        if (k?.trim()) query[k.trim()] = (v ?? '').trim()
      }
    }
    let parsedBody: unknown = undefined
    if (selected.method !== 'GET' && bodyText.trim()) {
      try {
        parsedBody = JSON.parse(bodyText)
      } catch {
        addToast('Request body must be valid JSON.', 'warning')
        return
      }
    }

    const res = executeSimulatedApiRequest({
      method: selected.method,
      path: pathInput,
      environment: 'test',
      merchantId,
      apiKeyId: activeKey?.id,
      headers: {
        Authorization: `Bearer ${activeKey?.maskedValue ?? 'pk_test_sim_sandbox'}`,
        'Content-Type': 'application/json',
      },
      query,
      body: parsedBody,
    })
    setResponse(res)
    setHistory((prev) => [
      { label: `${selected.method} ${pathInput}`, status: res.status, durationMs: res.durationMs },
      ...prev.slice(0, 5),
    ])
    addToast(`Simulated ${res.status} ${res.statusText} (${res.durationMs}ms).`, res.status >= 400 ? 'warning' : 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Endpoint Explorer (Local Simulation)"
        description="Execute simulated API requests against existing PayRoute data without making external network calls."
      />

      <DeveloperSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-navy-900">Endpoints</h2>
          <div className="max-h-[480px] space-y-1.5 overflow-y-auto pr-1">
            {API_ENDPOINTS_CATALOG.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => pickEndpoint(ep.id)}
                className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                  selectedId === ep.id
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-surface-200 bg-surface-50 hover:bg-surface-100'
                }`}
              >
                <HttpMethodBadge method={ep.method} />
                <span className="truncate font-mono text-[11px] text-navy-800">{ep.path}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <HttpMethodBadge method={selected.method} />
                <h2 className="text-sm font-bold text-navy-900">{selected.summary}</h2>
              </div>
              <p className="mt-1 text-xs text-navy-500">{selected.description}</p>
            </div>
            <button
              type="button"
              onClick={handleSend}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <Play className="h-3.5 w-3.5" />
              Send Simulated Request
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-medium text-navy-600">Simulated Path</span>
              <input
                type="text"
                value={pathInput}
                onChange={(e) => setPathInput(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 font-mono text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Merchant Context</span>
              <select
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs"
              >
                {DEMO_MERCHANTS.map((m) => (
                  <option key={m.merchantId} value={m.merchantId}>{m.merchantName}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-navy-600">Query Params (e.g. status=Completed&limit=5)</span>
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="key=value&key2=value2"
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 font-mono text-xs"
            />
          </label>

          {selected.method !== 'GET' && (
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-navy-600">JSON Request Body</span>
              <textarea
                rows={5}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-navy-900 p-3 font-mono text-xs text-surface-50"
              />
            </label>
          )}

          {response && (
            <div className="space-y-2 rounded-xl border border-surface-200 bg-surface-100/70 p-4 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HttpStatusBadge status={response.status} />
                  <span className="font-semibold text-navy-800">{response.statusText}</span>
                </div>
                <span className="text-navy-500">Duration: {response.durationMs} ms · Local simulation</span>
              </div>
              <pre className="max-h-64 overflow-auto rounded-lg bg-navy-900 p-3 font-mono text-[11px] text-success-100">
                {JSON.stringify(response.body, null, 2)}
              </pre>
            </div>
          )}

          {history.length > 0 && (
            <div className="border-t border-surface-200 pt-3">
              <p className="mb-2 text-xs font-semibold text-navy-700">Session History</p>
              <div className="flex flex-wrap gap-2 text-[11px]">
                {history.map((h, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 rounded-md border border-surface-300 bg-surface-50 px-2 py-1 font-mono">
                    {h.label} <HttpStatusBadge status={h.status} /> {h.durationMs}ms
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
