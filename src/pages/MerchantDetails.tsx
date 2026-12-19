import { useMemo, useState } from 'react'
import { ArrowLeft, Globe, Mail, MapPin, Phone } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  getMerchantById,
  transitionMerchantStatus,
} from '../services/merchantService'
import { getMerchantAuditLogs } from '../services/merchantAuditService'
import { getTransactions } from '../services/simulationService'
import { getRefunds } from '../services/refundService'
import { getMerchantAnalytics } from '../services/merchantAnalyticsService'
import { getMerchantConfiguration } from '../services/merchantConfigurationService'
import { formatCurrencyFromMinor, formatInrFromPaise } from '../utils/currency'
import Card from '../components/ui/Card'
import LifecycleStatusBadge from '../components/ui/LifecycleStatusBadge'
import MerchantStatusBadge from '../components/merchants/MerchantStatusBadge'
import MerchantPaymentConfigPanel from '../components/merchants/MerchantPaymentConfigPanel'
import MerchantRoutingConfigPanel from '../components/merchants/MerchantRoutingConfigPanel'

type TabKey =
  | 'overview'
  | 'verification'
  | 'payment-config'
  | 'routing'
  | 'transactions'
  | 'analytics'
  | 'audit'

export default function MerchantDetails() {
  const { merchantId } = useParams<{ merchantId: string }>()
  const [activeTab, setActiveTab] = useState<TabKey>('overview')
  const [refreshTick, setRefreshTick] = useState(0)

  const merchant = useMemo(() => {
    void refreshTick
    return merchantId ? getMerchantById(merchantId) : undefined
  }, [merchantId, refreshTick])

  const txns = useMemo(() => {
    void refreshTick
    return merchant
      ? getTransactions().filter((t) => t.merchantId === merchant.merchantId)
      : []
  }, [merchant, refreshTick])

  const refunds = useMemo(() => {
    void refreshTick
    if (!merchant) return []
    const txnIds = new Set(txns.map((t) => t.id))
    return getRefunds().filter((r) => txnIds.has(r.transactionId))
  }, [merchant, txns, refreshTick])

  const auditLogs = useMemo(() => {
    void refreshTick
    return merchant ? getMerchantAuditLogs(merchant.merchantId) : []
  }, [merchant, refreshTick])

  const analytics = useMemo(() => {
    void refreshTick
    return merchant
      ? getMerchantAnalytics({ merchantId: merchant.merchantId, dateWindow: '90d' })
      : null
  }, [merchant, refreshTick])

  const config = useMemo(() => {
    void refreshTick
    return merchant ? getMerchantConfiguration(merchant.merchantId) : null
  }, [merchant, refreshTick])

  if (!merchant) {
    return (
      <Card className="p-8 text-center">
        <h2 className="text-base font-semibold text-navy-900">
          Merchant Not Found
        </h2>
        <Link
          to="/merchants"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Merchants
        </Link>
      </Card>
    )
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'overview', label: 'Overview & Contact' },
    { key: 'verification', label: 'Verification' },
    { key: 'payment-config', label: 'Payment Config' },
    { key: 'routing', label: 'Routing Config' },
    { key: 'transactions', label: `Transactions & Refunds (${txns.length})` },
    { key: 'analytics', label: 'Analytics' },
    { key: 'audit', label: `Audit Logs (${auditLogs.length})` },
  ]

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Status Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/merchants"
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-surface-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Merchants
          </Link>
          <span className="font-mono text-xs text-navy-400">
            {merchant.merchantId}
          </span>
          <MerchantStatusBadge status={merchant.status} />
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {merchant.status !== 'Active' && merchant.status !== 'Rejected' && (
            <button
              type="button"
              onClick={() => {
                transitionMerchantStatus(merchant.merchantId, 'Active')
                setRefreshTick((t) => t + 1)
              }}
              className="rounded-lg bg-success-600 px-3 py-1.5 font-semibold text-white hover:bg-success-700"
            >
              Activate
            </button>
          )}
          {merchant.status === 'Active' && (
            <>
              <button
                type="button"
                onClick={() => {
                  transitionMerchantStatus(merchant.merchantId, 'Inactive')
                  setRefreshTick((t) => t + 1)
                }}
                className="rounded-lg border border-surface-300 bg-surface-50 px-3 py-1.5 font-semibold text-navy-700"
              >
                Deactivate
              </button>
              <button
                type="button"
                onClick={() => {
                  transitionMerchantStatus(merchant.merchantId, 'Suspended')
                  setRefreshTick((t) => t + 1)
                }}
                className="rounded-lg bg-purple-600 px-3 py-1.5 font-semibold text-white hover:bg-purple-700"
              >
                Suspend
              </button>
            </>
          )}
          {merchant.status === 'Suspended' && (
            <button
              type="button"
              onClick={() => {
                transitionMerchantStatus(merchant.merchantId, 'Active')
                setRefreshTick((t) => t + 1)
              }}
              className="rounded-lg bg-primary-600 px-3 py-1.5 font-semibold text-white"
            >
              Reactivate
            </button>
          )}
        </div>
      </div>

      {/* Header Summary Card */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-navy-900">
              {merchant.merchantName}
            </h1>
            <p className="mt-0.5 text-xs text-navy-500">
              {merchant.businessProfile?.registeredBusinessName ?? merchant.merchantName} ·{' '}
              {merchant.businessCategory} · Registered {merchant.registrationDate}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-6 text-right text-xs">
            <div>
              <p className="text-navy-500">Volume</p>
              <p className="font-bold text-navy-900">
                {formatInrFromPaise(merchant.transactionVolumeMinor)}
              </p>
            </div>
            <div>
              <p className="text-navy-500">Transactions</p>
              <p className="font-bold text-navy-900">{merchant.transactionCount}</p>
            </div>
            <div>
              <p className="text-navy-500">Success Rate</p>
              <p className="font-bold text-success-700">{merchant.successRate}%</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-5 flex flex-wrap gap-1 border-t border-surface-200 pt-3">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.key
                  ? 'bg-primary-600 text-white'
                  : 'text-navy-600 hover:bg-surface-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Tab Content */}
      <Card className="p-6 text-xs">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-navy-900">
                Business Overview
              </h2>
              <p className="text-navy-600">
                {merchant.businessProfile?.description ??
                  'Simulated merchant account onboarded into PayRoute orchestration.'}
              </p>
              <dl className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <dt className="text-navy-500">Business Type</dt>
                  <dd className="font-semibold text-navy-900">
                    {merchant.businessProfile?.businessType ?? 'Private Limited'}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Dummy Reg. Number</dt>
                  <dd className="font-mono font-semibold text-navy-900">
                    {merchant.businessProfile?.registrationNumber ?? 'SIM-REG-NA'}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Preferred Gateway</dt>
                  <dd className="font-semibold text-navy-900">
                    {merchant.preferredGateway}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-500">Settlement Cycle</dt>
                  <dd className="font-semibold text-navy-900">
                    {config?.payment.settlementCycle ?? 'T+1'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-navy-900">
                Contact Information
              </h2>
              <p className="font-semibold text-navy-800">
                Contact: {merchant.businessProfile?.contactPerson ?? 'Operations Lead'}
              </p>
              <div className="flex items-center gap-2 text-navy-700">
                <Mail className="h-3.5 w-3.5 text-navy-400" />
                {merchant.email}
              </div>
              <div className="flex items-center gap-2 text-navy-700">
                <Phone className="h-3.5 w-3.5 text-navy-400" />
                {merchant.contactPhone}
              </div>
              <div className="flex items-center gap-2 text-navy-700">
                <Globe className="h-3.5 w-3.5 text-navy-400" />
                {merchant.businessProfile?.website ?? 'https://merchant.sim'}
              </div>
              <div className="flex items-center gap-2 text-navy-700">
                <MapPin className="h-3.5 w-3.5 text-navy-400" />
                {merchant.businessProfile
                  ? `${merchant.businessProfile.address}, ${merchant.businessProfile.city}, ${merchant.country}`
                  : merchant.country}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'verification' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-900">
                Simulated Verification Status:{' '}
                <span className="text-primary-700">
                  {merchant.verification?.status ?? 'Pending'}
                </span>
              </h2>
              <Link
                to="/merchants/verification"
                className="rounded-lg bg-primary-600 px-3 py-1.5 font-semibold text-white"
              >
                Open Verification Queue
              </Link>
            </div>
            <p className="text-navy-600">
              {merchant.verification?.comments ?? 'No review notes recorded.'}
            </p>
            {merchant.verification?.reviewerName && (
              <p className="text-navy-500">
                Reviewed by {merchant.verification.reviewerName} on{' '}
                {merchant.verification.reviewedAt}
              </p>
            )}
          </div>
        )}

        {activeTab === 'payment-config' && (
          <MerchantPaymentConfigPanel
            merchantId={merchant.merchantId}
            onSaved={() => setRefreshTick((t) => t + 1)}
          />
        )}

        {activeTab === 'routing' && (
          <MerchantRoutingConfigPanel
            merchantId={merchant.merchantId}
            onSaved={() => setRefreshTick((t) => t + 1)}
          />
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-navy-900">
              Merchant Transactions ({txns.length}) & Refunds ({refunds.length})
            </h2>
            {txns.length === 0 ? (
              <p className="text-navy-500">No simulated transactions yet.</p>
            ) : (
              <div className="space-y-2">
                {txns.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-200 p-3"
                  >
                    <div>
                      <span className="font-mono font-semibold text-navy-900">
                        {t.id}
                      </span>
                      <span className="ml-2 text-navy-500">
                        {t.paymentMethod} · {t.finalGateway ?? t.gateway}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-navy-900">
                        {formatCurrencyFromMinor(t.amountMinor, t.currency)}
                      </span>
                      <LifecycleStatusBadge status={t.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && analytics && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-surface-200 p-3">
              <p className="text-navy-500">Total Txns</p>
              <p className="mt-1 text-lg font-bold text-navy-900">
                {analytics.totalTransactions}
              </p>
            </div>
            <div className="rounded-lg border border-surface-200 p-3">
              <p className="text-navy-500">Volume</p>
              <p className="mt-1 text-lg font-bold text-navy-900">
                {formatInrFromPaise(analytics.totalVolumeMinor)}
              </p>
            </div>
            <div className="rounded-lg border border-surface-200 p-3">
              <p className="text-navy-500">Refund Volume</p>
              <p className="mt-1 text-lg font-bold text-purple-700">
                {formatInrFromPaise(analytics.refundVolumeMinor)}
              </p>
            </div>
            <div className="rounded-lg border border-surface-200 p-3">
              <p className="text-navy-500">Avg Ticket</p>
              <p className="mt-1 text-lg font-bold text-navy-900">
                {formatInrFromPaise(analytics.avgTransactionValueMinor)}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-2">
            {auditLogs.length === 0 ? (
              <p className="text-navy-500">No audit logs recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.eventId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-200 p-3"
                >
                  <div>
                    <span className="font-mono font-bold text-navy-900">
                      {log.eventId}
                    </span>{' '}
                    <span className="rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700">
                      {log.eventType}
                    </span>
                    <p className="mt-1 text-navy-700">{log.description}</p>
                  </div>
                  <span className="font-mono text-[11px] text-navy-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </Card>
    </div>
  )
}
