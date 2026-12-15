import { Mail, Phone, Server, X } from 'lucide-react'
import type { MerchantWithStats } from '../../services/merchantService'
import { getTransactions } from '../../services/simulationService'
import { formatCurrencyFromMinor, formatInrFromPaise } from '../../utils/currency'
import LifecycleStatusBadge from '../ui/LifecycleStatusBadge'

interface MerchantDetailsDrawerProps {
  merchant: MerchantWithStats | null
  onClose: () => void
}

export default function MerchantDetailsDrawer({
  merchant,
  onClose,
}: MerchantDetailsDrawerProps) {
  if (!merchant) return null

  const recentTxns = getTransactions()
    .filter((t) => t.merchantId === merchant.merchantId)
    .slice(0, 6)

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-navy-900/30 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${merchant.merchantName}`}
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-surface-50 shadow-modal">
        <div className="flex items-start justify-between border-b border-surface-300 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-navy-900">
                {merchant.merchantName}
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  merchant.status === 'Active'
                    ? 'border-success-200 bg-success-50 text-success-700'
                    : 'border-surface-300 bg-surface-200 text-navy-600'
                }`}
              >
                {merchant.status}
              </span>
            </div>
            <p className="mt-0.5 font-mono text-xs text-navy-500">
              {merchant.merchantId} · {merchant.businessCategory}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-navy-400 hover:bg-surface-200 hover:text-navy-800"
            aria-label="Close merchant drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-surface-300 bg-surface-100 p-4">
            <div>
              <p className="text-navy-500">Total Volume</p>
              <p className="mt-0.5 text-lg font-bold text-navy-900">
                {formatInrFromPaise(merchant.transactionVolumeMinor)}
              </p>
            </div>
            <div>
              <p className="text-navy-500">Transactions</p>
              <p className="mt-0.5 text-lg font-bold text-navy-900">
                {merchant.transactionCount}
              </p>
            </div>
          </div>

          {/* Contact & Gateway Info */}
          <div className="space-y-2.5 rounded-xl border border-surface-300 p-4">
            <h3 className="font-semibold uppercase tracking-wider text-navy-500">
              Merchant & Gateway Profile
            </h3>
            <div className="flex items-center gap-2 text-navy-700">
              <Mail className="h-3.5 w-3.5 text-navy-400" />
              <span>{merchant.email}</span>
            </div>
            <div className="flex items-center gap-2 text-navy-700">
              <Phone className="h-3.5 w-3.5 text-navy-400" />
              <span>{merchant.contactPhone}</span>
            </div>
            <div className="flex items-center gap-2 text-navy-700">
              <Server className="h-3.5 w-3.5 text-navy-400" />
              <span>
                Preferred Gateway: <strong>{merchant.preferredGateway}</strong> ·
                Country: {merchant.country}
              </span>
            </div>
            <p className="text-navy-500">
              Registered: {merchant.registrationDate}
            </p>
          </div>

          {/* Recent Transactions */}
          <div>
            <h3 className="mb-2 font-semibold uppercase tracking-wider text-navy-500">
              Recent Simulated Transactions
            </h3>
            {recentTxns.length === 0 ? (
              <p className="rounded-lg border border-surface-200 bg-surface-50 p-4 text-center text-navy-500">
                No simulated transactions recorded for this merchant yet.
              </p>
            ) : (
              <div className="space-y-2">
                {recentTxns.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-lg border border-surface-200 bg-surface-50 p-3"
                  >
                    <div>
                      <p className="font-mono font-semibold text-navy-900">{t.id}</p>
                      <p className="text-[11px] text-navy-500">
                        {t.paymentMethod} · {t.gateway}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-navy-900">
                        {formatCurrencyFromMinor(t.amountMinor, t.currency)}
                      </p>
                      <LifecycleStatusBadge status={t.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
