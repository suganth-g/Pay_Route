import { useState } from 'react'
import { CheckCircle2, RotateCcw, Save, Trash2 } from 'lucide-react'
import type { CurrencyCode, SimulationPaymentMethod } from '../types'
import {
  DEFAULT_APP_SETTINGS,
  getAppSettings,
  resetAppSettings,
  saveAppSettings,
  type AppSettings,
} from '../services/settingsService'
import { clearAllPayRouteData } from '../utils/storageHelpers'
import PageHeader from '../components/common/PageHeader'
import SettingsSection from '../components/settings/SettingsSection'
import SettingsToggle from '../components/settings/SettingsToggle'

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(() => getAppSettings())
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)
  const [confirmClearData, setConfirmClearData] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings.general.appName.trim()) {
      setError('Application Name is required.')
      return
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(settings.securityDisplay.adminEmail.trim())) {
      setError('Enter a valid Admin Email address.')
      return
    }
    setError(null)
    saveAppSettings(settings)
    setSavedMessage('Settings saved to localStorage.')
    window.setTimeout(() => setSavedMessage(null), 3000)
  }

  const handleReset = () => {
    const defaults = resetAppSettings()
    setSettings(defaults)
    setError(null)
    setSavedMessage('Settings restored to defaults.')
    window.setTimeout(() => setSavedMessage(null), 3000)
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Settings"
          description="Configure PayRoute workspace preferences, appearance, notifications, and simulated display defaults."
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 text-xs font-medium text-navy-700 hover:bg-surface-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <Save className="h-3.5 w-3.5" />
            Save Settings
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs font-medium text-danger-700"
        >
          {error}
        </div>
      )}

      {savedMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-success-200 bg-success-50 p-3 text-xs font-medium text-success-800"
        >
          <CheckCircle2 className="h-4 w-4 text-success-600" />
          <span>{savedMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* A. General Settings */}
        <SettingsSection
          title="General Settings"
          description="Workspace metadata, timezone, and formatting defaults."
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-700">
              Application Name
            </label>
            <input
              type="text"
              value={settings.general.appName}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  general: { ...settings.general, appName: e.target.value },
                })
              }
              className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-700">
              Application Description
            </label>
            <input
              type="text"
              value={settings.general.appDescription}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  general: { ...settings.general, appDescription: e.target.value },
                })
              }
              className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">
                Timezone
              </label>
              <select
                value={settings.general.timezone}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    general: { ...settings.general, timezone: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">
                Date Format
              </label>
              <select
                value={settings.general.dateFormat}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    general: {
                      ...settings.general,
                      dateFormat: e.target.value as AppSettings['general']['dateFormat'],
                    },
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">
                Display Currency
              </label>
              <select
                value={settings.general.currencyDisplay}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    general: {
                      ...settings.general,
                      currencyDisplay: e.target.value as CurrencyCode,
                    },
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>
        </SettingsSection>

        {/* B. Appearance Settings */}
        <SettingsSection
          title="Appearance Settings"
          description="Theme preference, sidebar layout, and table density."
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">
                Theme Preference
              </label>
              <select
                value={settings.appearance.theme}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    appearance: {
                      ...settings.appearance,
                      theme: e.target.value as 'light' | 'dark',
                    },
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
              >
                <option value="light">Light Theme (Active Design System)</option>
                <option value="dark" disabled>
                  Dark Theme (Not Supported in Current Palette)
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">
                Table Density
              </label>
              <select
                value={settings.appearance.tableDensity}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    appearance: {
                      ...settings.appearance,
                      tableDensity: e.target.value as 'comfortable' | 'compact',
                    },
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </div>
          </div>
          <SettingsToggle
            id="set-compact-sidebar"
            label="Compact Sidebar Default"
            description="Prefer collapsed navigation rail on desktop viewports."
            checked={settings.appearance.compactSidebar}
            onChange={(checked) =>
              setSettings({
                ...settings,
                appearance: { ...settings.appearance, compactSidebar: checked },
              })
            }
          />
          <SettingsToggle
            id="set-sim-banner"
            label="Show Simulation Badges"
            description="Clearly label simulated telemetry and sandbox views."
            checked={settings.appearance.showSimulatedBanner}
            onChange={(checked) =>
              setSettings({
                ...settings,
                appearance: {
                  ...settings.appearance,
                  showSimulatedBanner: checked,
                },
              })
            }
          />
        </SettingsSection>

        {/* C. Notification Settings */}
        <SettingsSection
          title="Notification Settings"
          description="Control which simulated events surface in the alert center."
        >
          <SettingsToggle
            id="notif-success"
            label="Payment Success Notifications"
            description="Log simulated successful transactions."
            checked={settings.notifications.paymentSuccess}
            onChange={(checked) =>
              setSettings({
                ...settings,
                notifications: {
                  ...settings.notifications,
                  paymentSuccess: checked,
                },
              })
            }
          />
          <SettingsToggle
            id="notif-failure"
            label="Payment Failure Alerts"
            description="Highlight simulated failed and timed-out transactions."
            checked={settings.notifications.paymentFailure}
            onChange={(checked) =>
              setSettings({
                ...settings,
                notifications: {
                  ...settings.notifications,
                  paymentFailure: checked,
                },
              })
            }
          />
          <SettingsToggle
            id="notif-gw"
            label="Gateway Health & Failover Alerts"
            description="Show circuit breaker openings and degraded gateway probes."
            checked={settings.notifications.gatewayFailure}
            onChange={(checked) =>
              setSettings({
                ...settings,
                notifications: {
                  ...settings.notifications,
                  gatewayFailure: checked,
                },
              })
            }
          />
          <SettingsToggle
            id="notif-refund"
            label="Refund Updates"
            description="Show simulated full and partial refund events."
            checked={settings.notifications.refundUpdates}
            onChange={(checked) =>
              setSettings({
                ...settings,
                notifications: {
                  ...settings.notifications,
                  refundUpdates: checked,
                },
              })
            }
          />
          <SettingsToggle
            id="notif-sys"
            label="System Notifications"
            description="Display orchestration configuration update alerts."
            checked={settings.notifications.systemAlerts}
            onChange={(checked) =>
              setSettings({
                ...settings,
                notifications: {
                  ...settings.notifications,
                  systemAlerts: checked,
                },
              })
            }
          />
        </SettingsSection>

        {/* D. Payment Display & E. Security Settings */}
        <div className="space-y-6">
          <SettingsSection
            title="Payment Display Settings"
            description="Default filters, pagination size, and sorting for simulated ledgers."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-navy-700">
                  Default Payment Method Filter
                </label>
                <select
                  value={settings.paymentDisplay.defaultPaymentMethodFilter}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      paymentDisplay: {
                        ...settings.paymentDisplay,
                        defaultPaymentMethodFilter: e.target.value as
                          | 'ALL'
                          | SimulationPaymentMethod,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
                >
                  <option value="ALL">All Methods</option>
                  <option value="UPI">UPI</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Wallet">Wallet</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-navy-700">
                  Transaction Page Size
                </label>
                <select
                  value={settings.paymentDisplay.transactionPageSize}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      paymentDisplay: {
                        ...settings.paymentDisplay,
                        transactionPageSize: Number(e.target.value) as 5 | 8 | 15,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
                >
                  <option value={5}>5 rows</option>
                  <option value={8}>8 rows</option>
                  <option value={15}>15 rows</option>
                </select>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection
            id="security"
            title="Admin Profile & Session Preference"
            description="Display identity and UI session timeout preference (no backend auth in sandbox)."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-navy-700">
                  Admin Display Name
                </label>
                <input
                  type="text"
                  value={settings.securityDisplay.adminDisplayName}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      securityDisplay: {
                        ...settings.securityDisplay,
                        adminDisplayName: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-navy-700">
                  Admin Email
                </label>
                <input
                  type="email"
                  value={settings.securityDisplay.adminEmail}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      securityDisplay: {
                        ...settings.securityDisplay,
                        adminEmail: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">
                UI Session Timeout Preference
              </label>
              <select
                value={settings.securityDisplay.sessionTimeoutMinutes}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    securityDisplay: {
                      ...settings.securityDisplay,
                      sessionTimeoutMinutes: Number(e.target.value) as 15 | 30 | 60,
                    },
                  })
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-xs"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
          </SettingsSection>

          <SettingsSection
            title="Sandbox Data Management"
            description="Clear all simulated transactions, refunds, merchants, gateways, routing history, audit logs, and settings from browser localStorage."
          >
            {!confirmClearData ? (
              <button
                type="button"
                onClick={() => setConfirmClearData(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-danger-200 bg-danger-50 px-4 py-2 text-xs font-semibold text-danger-700 hover:bg-danger-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All PayRoute Data
              </button>
            ) : (
              <div className="space-y-3 rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs">
                <p className="font-semibold text-danger-800">
                  Are you sure you want to clear all 17 PayRoute localStorage keys and restore clean seed data?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearAllPayRouteData()
                      setSettings(DEFAULT_APP_SETTINGS)
                      setConfirmClearData(false)
                      setSavedMessage(
                        'All PayRoute localStorage data cleared. Refreshing restores clean default seed data.'
                      )
                      window.setTimeout(() => setSavedMessage(null), 4000)
                    }}
                    className="rounded-lg bg-danger-600 px-3.5 py-1.5 font-semibold text-white hover:bg-danger-700"
                  >
                    Yes, Clear All Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearData(false)}
                    className="rounded-lg border border-surface-300 bg-white px-3.5 py-1.5 font-medium text-navy-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </SettingsSection>
        </div>
      </div>
    </form>
  )
}
