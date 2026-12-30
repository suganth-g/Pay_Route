import { useRef, useState } from 'react'
import { Copy } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import {
  SDK_SNIPPETS,
  type SdkLanguage,
  type SdkUseCase,
} from '../../data/developerMockData'

const LANGS: SdkLanguage[] = ['JavaScript', 'TypeScript', 'Java', 'Python']
const USE_CASES: { id: SdkUseCase; label: string }[] = [
  { id: 'create_payment', label: 'Create Payment' },
  { id: 'get_payment', label: 'Retrieve Payment' },
  { id: 'refund_payment', label: 'Refund Payment' },
  { id: 'verify_webhook', label: 'Verify Webhook Signature' },
]

export default function SdkExamples() {
  const [lang, setLang] = useState<SdkLanguage>('JavaScript')
  const [useCase, setUseCase] = useState<SdkUseCase>('create_payment')
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastSeqRef = useRef(0)

  const code = SDK_SNIPPETS[lang][useCase]

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      toastSeqRef.current += 1
      const id = toastSeqRef.current
      setToasts((prev) => [...prev, { id, message: `${lang} snippet copied.`, variant: 'success' }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 2500)
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="SDK & Integration Examples"
        description="Illustrative multi-language snippets only (not published production SDK packages)."
      />

      <DeveloperSubNav />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {LANGS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  lang === l
                    ? 'bg-primary-600 text-white'
                    : 'border border-surface-300 bg-surface-50 text-navy-700'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs font-semibold text-navy-700 hover:bg-surface-100"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Snippet
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {USE_CASES.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setUseCase(u.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                useCase === u.id
                  ? 'bg-primary-50 text-primary-700 ring-1 ring-primary-200'
                  : 'text-navy-600 hover:bg-surface-100'
              }`}
            >
              {u.label}
            </button>
          ))}
        </div>

        <pre className="overflow-auto rounded-xl bg-navy-900 p-5 font-mono text-xs leading-relaxed text-surface-50">
          {code}
        </pre>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
