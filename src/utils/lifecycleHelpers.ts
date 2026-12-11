import type {
  LifecycleStatusCategory,
  PaymentLifecycleStage,
  RefundStatus,
} from '../types'

export const ALL_LIFECYCLE_STAGES: PaymentLifecycleStage[] = [
  'Payment Initiated',
  'Payment Validated',
  'Gateway Selection',
  'Payment Processing',
  'Payment Successful',
  'Payment Failed',
  'Payment Pending',
  'Payment Timeout',
  'Payment Reversed',
  'Refund Initiated',
  'Refund Completed',
]

/**
 * Maps each of the 11 payment lifecycle stages to a consistent color category:
 * Success (Green), Failed (Red), Pending (Orange), Processing (Blue), Reversed (Purple), Unknown (Grey).
 */
export function getLifecycleCategory(
  stage: PaymentLifecycleStage | RefundStatus | string
): LifecycleStatusCategory {
  switch (stage) {
    case 'Payment Successful':
    case 'Refund Completed':
    case 'Completed':
      return 'success'
    case 'Payment Failed':
    case 'Payment Timeout':
    case 'Failed':
      return 'failed'
    case 'Payment Pending':
    case 'Payment Initiated':
    case 'Refund Initiated':
    case 'Initiated':
      return 'pending'
    case 'Payment Validated':
    case 'Gateway Selection':
    case 'Payment Processing':
    case 'Processing':
      return 'processing'
    case 'Payment Reversed':
      return 'reversed'
    default:
      return 'unknown'
  }
}

export const categoryBadgeStyles: Record<LifecycleStatusCategory, string> = {
  success: 'bg-success-50 text-success-700 border-success-100',
  failed: 'bg-danger-50 text-danger-700 border-danger-100',
  pending: 'bg-warning-50 text-warning-700 border-warning-100',
  processing: 'bg-primary-50 text-primary-700 border-primary-100',
  reversed: 'bg-purple-50 text-purple-700 border-purple-100',
  unknown: 'bg-surface-200 text-navy-600 border-surface-300',
}

export const categoryDotStyles: Record<LifecycleStatusCategory, string> = {
  success: 'bg-success-500',
  failed: 'bg-danger-500',
  pending: 'bg-warning-500',
  processing: 'bg-primary-500',
  reversed: 'bg-purple-500',
  unknown: 'bg-navy-400',
}

export const categoryLabelMap: Record<LifecycleStatusCategory, string> = {
  success: 'Success',
  failed: 'Failed',
  pending: 'Pending',
  processing: 'Processing',
  reversed: 'Reversed',
  unknown: 'Unknown',
}
