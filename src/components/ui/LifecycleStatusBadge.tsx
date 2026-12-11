import type { PaymentLifecycleStage, RefundStatus } from '../../types'
import { cn } from '../../utils/cn'
import {
  categoryBadgeStyles,
  categoryDotStyles,
  getLifecycleCategory,
} from '../../utils/lifecycleHelpers'

interface LifecycleStatusBadgeProps {
  status: PaymentLifecycleStage | RefundStatus
  showDot?: boolean
  size?: 'sm' | 'md'
}

export default function LifecycleStatusBadge({
  status,
  showDot = true,
  size = 'sm',
}: LifecycleStatusBadgeProps) {
  const category = getLifecycleCategory(status)

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap',
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs',
        categoryBadgeStyles[category]
      )}
    >
      {showDot && (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', categoryDotStyles[category])}
          aria-hidden="true"
        />
      )}
      {status}
    </span>
  )
}
