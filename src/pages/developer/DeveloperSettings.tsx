import { useRef, useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import type { DevEnvironment, DeveloperSettings } from '../../types/developer'
import {
  getDeveloperSettings,
  resetDeveloperAuditAndSettings,
  saveDeveloperSettings,
} from '../../services/developerAuditService'
import { resetApiKeysDemoData } from '../../services/developerApiKeyService'
import { resetWebhooksDemoData } from '../../services/webhookService'
import { resetWebhookEventsDemoData } from '../../services/webhookEventService'
import { resetDeliveriesDemoData } from '../../services/webhookDeliveryService'
import { resetApiLogsDemoData } from '../../services/apiLogService'
import { resetRateLimitsDemoData } from '../../services/rateLimitSimulationService'

export default function DeveloperSettingsPage() {
  const [settings, setSettings] = useState<DeveloperSettings>(() =>
    getDeveloperSettings()
  )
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

  const handleSave = () => {
    setSettings(saveDeveloperSettings(settings))
    addToast('Developer portal settings saved.', 'success')
  }

  const handleResetAll = () => {
    if (!window.confirm('Reset all simulated Developer Portal data (keys, webhooks, logs, rate limits, settings) to demo defaults?')) {
      return
    }
    resetDeveloperAuditAndSettings()
    resetApiKeysDemoData()
    resetWebhooksDemoData()
    resetWebhookEventsDemoData()
    resetDeliveriesDemoData()
    resetApiLogsDemoData()
    resetRateLimitsDemoData()
    setSettings(getDeveloperSettings())
    addToast('All developer demo data restored.', 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer Environment Settings"
        description="Configure sandbox defaults, webhook retry policies, and simulated notifications. No live production environment exists."
      />

      <DeveloperSubNav />

      <Card className="space-y-5 text-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1">
            <span className="font-medium text-navy-600">Default Environment</span>
            <select
              value={settings.defaultEnvironment}
              onChange={(e) =>
                setSettings({ ...settings, defaultEnvironment: e.target.value as DevEnvironment })
              }
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            >
              <option value="test">Test Sandbox</option>
              <option value="live_placeholder">Live Placeholder</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-navy-600">API Version</span>
            <input
              type="text"
              value={settings.defaultApiVersion}
              onChange={(e) => setSettings({ ...settings, defaultApiVersion: e.target.value })}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 font-mono text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-navy-600">Default Timeout (ms)</span>
            <input
              type="number"
              min={500}
              max={30000}
              value={settings.defaultTimeoutMs}
              onChange={(e) => setSettings({ ...settings, defaultTimeoutMs: Number(e.target.value) })}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-navy-600">Default Max Retries</span>
            <input
              type="number"
              min={1}
              max={10}
              value={settings.defaultMaxRetries}
              onChange={(e) => setSettings({ ...settings, defaultMaxRetries: Number(e.target.value) })}
              className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="inline-flex items-center gap-2 font-medium text-navy-700">
            <input
              type="checkbox"
              checked={settings.notifyOnWebhookFailure}
              onChange={(e) => setSettings({ ...settings, notifyOnWebhookFailure: e.target.checked })}
            />
            Notify on webhook failure
          </label>
          <label className="inline-flex items-center gap-2 font-medium text-navy-700">
            <input
              type="checkbox"
              checked={settings.notifyOnRateLimitWarning}
              onChange={(e) => setSettings({ ...settings, notifyOnRateLimitWarning: e.target.checked })}
            />
            Notify on rate-limit warning
          </label>
          <label className="inline-flex items-center gap-2 font-medium text-navy-700">
            <input
              type="checkbox"
              checked={settings.notifyOnKeyExpiring}
              onChange={(e) => setSettings({ ...settings, notifyOnKeyExpiring: e.target.checked })}
            />
            Notify on expiring API keys
          </label>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-surface-200 pt-4">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700"
          >
            <Save className="h-4 w-4" /> Save Settings
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-danger-200 bg-danger-50 px-4 py-2 font-semibold text-danger-700 hover:bg-danger-100"
          >
            <RotateCcw className="h-4 w-4" /> Reset Developer Demo Data
          </button>
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
