import type {
  ApiKeyStatus,
  DevEnvironment,
  HttpMethod,
  WebhookDeliveryStatus,
} from '../../types/developer'
import { cn } from '../../utils/cn'

const base =
  'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap'

const METHOD_STYLES: Record<HttpMethod, string> = {
  GET: 'bg-success-50 text-success-700 border-success-100',
  POST: 'bg-primary-50 text-primary-700 border-primary-200',
  PUT: 'bg-warning-50 text-warning-700 border-warning-100',
  PATCH: 'bg-purple-50 text-purple-700 border-purple-100',
  DELETE: 'bg-danger-50 text-danger-700 border-danger-100',
}

const DELIVERY_STYLES: Record<WebhookDeliveryStatus, string> = {
  Pending: 'bg-surface-200 text-navy-700 border-surface-300',
  Queued: 'bg-primary-50 text-primary-700 border-primary-200',
  Delivering: 'bg-purple-50 text-purple-700 border-purple-100',
  Delivered: 'bg-success-50 text-success-700 border-success-100',
  Failed: 'bg-danger-50 text-danger-700 border-danger-100',
  Retrying: 'bg-warning-50 text-warning-700 border-warning-100',
  Cancelled: 'bg-surface-200 text-navy-500 border-surface-300',
}

const KEY_STYLES: Record<ApiKeyStatus, string> = {
  Active: 'bg-success-50 text-success-700 border-success-100',
  Revoked: 'bg-danger-50 text-danger-700 border-danger-100',
  Expired: 'bg-warning-50 text-warning-700 border-warning-100',
}

export function HttpMethodBadge({ method }: { method: HttpMethod }) {
  return <span className={cn(base, 'font-mono', METHOD_STYLES[method])}>{method}</span>
}

export function EnvironmentBadge({ env }: { env: DevEnvironment }) {
  return (
    <span
      className={cn(
        base,
        env === 'test'
          ? 'bg-primary-50 text-primary-700 border-primary-200'
          : 'bg-orange-50 text-orange-700 border-orange-200'
      )}
    >
      {env === 'test' ? 'Test Sandbox' : 'Live Placeholder'}
    </span>
  )
}

export function DeliveryStatusBadge({ status }: { status: WebhookDeliveryStatus }) {
  return <span className={cn(base, DELIVERY_STYLES[status])}>{status}</span>
}

export function ApiKeyStatusBadge({ status }: { status: ApiKeyStatus }) {
  return <span className={cn(base, KEY_STYLES[status])}>{status}</span>
}

export function HttpStatusBadge({ status }: { status: number | null }) {
  if (status === null) {
    return <span className={cn(base, 'bg-surface-200 text-navy-500 border-surface-300')}>—</span>
  }
  const style =
    status >= 200 && status < 300
      ? 'bg-success-50 text-success-700 border-success-100'
      : status >= 400 && status < 500
        ? 'bg-warning-50 text-warning-700 border-warning-100'
        : 'bg-danger-50 text-danger-700 border-danger-100'
  return <span className={cn(base, 'font-mono', style)}>{status}</span>
}
