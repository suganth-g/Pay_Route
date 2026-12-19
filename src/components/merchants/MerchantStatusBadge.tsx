import type { MerchantStatus } from '../../types'
import { cn } from '../../utils/cn'

const STATUS_STYLES: Record<MerchantStatus, string> = {
  Draft: 'border-surface-300 bg-surface-200 text-navy-600',
  Pending: 'border-warning-200 bg-warning-50 text-warning-700',
  'Under Review': 'border-primary-200 bg-primary-50 text-primary-700',
  Approved: 'border-success-200 bg-success-50 text-success-700',
  Active: 'border-success-200 bg-success-50 text-success-700',
  Rejected: 'border-danger-200 bg-danger-50 text-danger-700',
  Suspended: 'border-purple-200 bg-purple-50 text-purple-700',
  Inactive: 'border-surface-300 bg-surface-200 text-navy-600',
}

export default function MerchantStatusBadge({
  status,
}: {
  status: MerchantStatus
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        STATUS_STYLES[status] ?? 'border-surface-300 bg-surface-200 text-navy-600'
      )}
    >
      {status}
    </span>
  )
}
