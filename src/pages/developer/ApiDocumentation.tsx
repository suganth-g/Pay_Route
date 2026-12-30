import { useMemo, useRef, useState } from 'react'
import { Copy, Search } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import { HttpMethodBadge } from '../../components/developer/DeveloperBadges'
import {
  API_ENDPOINTS_CATALOG,
  WEBHOOK_EVENT_CATALOG,
} from '../../data/developerMockData'

export default function ApiDocumentation() {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastSeqRef = useRef(0)

  const addToast = (message: string) => {
    toastSeqRef.current += 1
    const id = toastSeqRef.current
    setToasts((prev) => [...prev, { id, message, variant: 'success' }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 2500)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return API_ENDPOINTS_CATALOG.filter((ep) => {
      if (selectedCategory !== 'ALL' && ep.category !== selectedCategory) return false
      if (!q) return true
      return (
        ep.path.toLowerCase().includes(q) ||
        ep.summary.toLowerCase().includes(q) ||
        ep.description.toLowerCase().includes(q)
      )
    })
  }, [search, selectedCategory])

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Documentation Center"
        description="Reference for PayRoute simulated v1 endpoints, authentication headers, payloads, and webhook events."
      />

      <DeveloperSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <Card className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search docs..."
              className="w-full rounded-lg border border-surface-300 bg-surface-50 py-2 pr-3 pl-9 text-xs"
            />
          </div>
          <div className="space-y-1 text-xs">
            {['ALL', 'Payments', 'Merchants', 'Gateways', 'Reconciliation', 'Webhooks'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`block w-full rounded-lg px-3 py-1.5 text-left font-semibold ${
                  selectedCategory === cat
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-navy-600 hover:bg-surface-100'
                }`}
              >
                {cat === 'ALL' ? 'All Endpoints' : `${cat} API`}
              </button>
            ))}
          </div>
          <div className="border-t border-surface-200 pt-3 text-[11px] text-navy-500">
            <p className="font-semibold text-navy-700">Authentication</p>
            <p className="mt-1 font-mono">Authorization: Bearer pk_test_sim_*</p>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          {filtered.map((ep) => (
            <Card key={ep.id} className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HttpMethodBadge method={ep.method} />
                  <code className="font-mono text-sm font-bold text-navy-900">{ep.path}</code>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`${ep.method} ${ep.path}`)
                      addToast(`Copied ${ep.method} ${ep.path}`)
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-surface-300 px-2 py-1 text-[11px] font-semibold text-navy-600"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <p className="text-navy-600">{ep.description}</p>
              <p className="text-[11px] text-navy-500">
                Errors: <span className="font-mono">{ep.errorCodes.join(', ')}</span>
              </p>
              <pre className="overflow-auto rounded-lg bg-navy-900 p-3 font-mono text-[11px] text-success-100">
                {JSON.stringify(ep.sampleResponse, null, 2)}
              </pre>
            </Card>
          ))}

          <Card>
            <h2 className="mb-3 text-sm font-bold text-navy-900">Webhook Event Reference</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {WEBHOOK_EVENT_CATALOG.map((ev) => (
                <div key={ev.type} className="rounded-lg border border-surface-200 bg-surface-50 p-2.5 text-xs">
                  <p className="font-mono font-semibold text-primary-700">{ev.type}</p>
                  <p className="mt-0.5 text-[11px] text-navy-500">{ev.description}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
