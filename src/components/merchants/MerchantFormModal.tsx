import { useState } from 'react'
import { X } from 'lucide-react'
import type { GatewayId } from '../../types'
import {
  validateMerchantInput,
  type ManagedMerchant,
  type MerchantCategory,
  type MerchantStatus,
} from '../../services/merchantService'

interface MerchantFormModalProps {
  initialMerchant?: ManagedMerchant | null
  onClose: () => void
  onSave: (data: Omit<ManagedMerchant, 'registrationDate' | 'isSimulated'>) => void
}

const CATEGORIES: MerchantCategory[] = [
  'E-Commerce',
  'SaaS',
  'Food & Delivery',
  'Travel & Hospitality',
  'EdTech',
  'Fintech',
  'Retail',
]

const STATUSES: MerchantStatus[] = [
  'Active',
  'Inactive',
  'Pending',
  'Under Review',
  'Approved',
  'Suspended',
  'Draft',
  'Rejected',
]

const GATEWAYS: GatewayId[] = ['Gateway A', 'Gateway B', 'Gateway C']

export default function MerchantFormModal({
  initialMerchant,
  onClose,
  onSave,
}: MerchantFormModalProps) {
  const [merchantId, setMerchantId] = useState(initialMerchant?.merchantId ?? '')
  const [merchantName, setMerchantName] = useState(
    initialMerchant?.merchantName ?? ''
  )
  const [email, setEmail] = useState(initialMerchant?.email ?? '')
  const [contactPhone, setContactPhone] = useState(
    initialMerchant?.contactPhone ?? '+91-98000-00000'
  )
  const [businessCategory, setBusinessCategory] = useState<MerchantCategory>(
    initialMerchant?.businessCategory ?? 'E-Commerce'
  )
  const [status, setStatus] = useState<MerchantStatus>(
    initialMerchant?.status ?? 'Active'
  )
  const [preferredGateway, setPreferredGateway] = useState<GatewayId>(
    initialMerchant?.preferredGateway ?? 'Gateway A'
  )
  const [country, setCountry] = useState(initialMerchant?.country ?? 'IN')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      merchantId,
      merchantName,
      email,
      contactPhone: contactPhone.trim() || '+91-98000-00000',
      businessCategory,
      status,
      preferredGateway,
      country: country.trim() || 'IN',
    }
    const validationError = validateMerchantInput(
      payload,
      initialMerchant?.merchantId
    )
    if (validationError) {
      setError(validationError)
      return
    }
    setError(null)
    onSave(payload)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl border border-surface-300 bg-surface-50 p-6 shadow-modal">
        <div className="flex items-center justify-between border-b border-surface-200 pb-3">
          <h2 className="text-base font-semibold text-navy-900">
            {initialMerchant ? 'Edit Merchant' : 'Add Simulated Merchant'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-navy-400 hover:bg-surface-200 hover:text-navy-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-danger-200 bg-danger-50 p-2.5 text-danger-700"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Merchant ID
              </label>
              <input
                type="text"
                value={merchantId}
                disabled={Boolean(initialMerchant)}
                onChange={(e) => setMerchantId(e.target.value)}
                placeholder="e.g. MER-106"
                className="w-full rounded-lg border border-surface-300 px-3 py-2 font-mono text-sm disabled:bg-surface-100"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Merchant Name
              </label>
              <input
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                placeholder="e.g. Acme Payments"
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-navy-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ops@merchant.sim"
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Contact Phone
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Business Category
              </label>
              <select
                value={businessCategory}
                onChange={(e) =>
                  setBusinessCategory(e.target.value as MerchantCategory)
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Preferred Gateway
              </label>
              <select
                value={preferredGateway}
                onChange={(e) =>
                  setPreferredGateway(e.target.value as GatewayId)
                }
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              >
                {GATEWAYS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MerchantStatus)}
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-navy-700">Country Code</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-28 rounded-lg border border-surface-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-surface-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-surface-300 px-4 py-2 font-medium text-navy-700 hover:bg-surface-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700"
            >
              {initialMerchant ? 'Save Changes' : 'Create Merchant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
