import type { CircuitBreakerState, ManagedGatewayStatus } from '../../types'
import { cn } from '../../utils/cn'

const gatewayStatusStyles: Record<ManagedGatewayStatus, string> = {
  Active: 'bg-success-50 text-success-700 border-success-100',
  Inactive: 'bg-surface-200 text-navy-600 border-surface-300',
  Degraded: 'bg-warning-50 text-warning-700 border-warning-100',
  Maintenance: 'bg-primary-50 text-primary-700 border-primary-100',
  Failed: 'bg-danger-50 text-danger-700 border-danger-100',
}

const circuitStyles: Record<CircuitBreakerState, string> = {
  Closed: 'bg-success-50 text-success-700 border-success-100',
  'Half-Open': 'bg-warning-50 text-warning-700 border-warning-100',
  Open: 'bg-danger-50 text-danger-700 border-danger-100',
}

export function GatewayStatusBadge({ status }: { status: ManagedGatewayStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        gatewayStatusStyles[status]
      )}
    >
      {status}
    </span>
  )
}

export function CircuitBreakerBadge({ state }: { state: CircuitBreakerState }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
        circuitStyles[state]
      )}
    >
      Circuit: {state}
    </span>
  )
}
