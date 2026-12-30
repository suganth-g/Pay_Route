export type DevEnvironment = 'test' | 'live_placeholder'

export type ApiKeyStatus = 'Active' | 'Revoked' | 'Expired'

export interface ApiKey {
  id: string
  name: string
  description: string
  prefix: string
  maskedValue: string
  environment: DevEnvironment
  merchantId: string
  merchantName: string
  status: ApiKeyStatus
  createdAt: string
  expiresAt: string | null
  lastUsedAt: string | null
  isSimulated: true
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type ApiEndpointCategory =
  | 'Payments'
  | 'Merchants'
  | 'Gateways'
  | 'Reconciliation'
  | 'Webhooks'

export interface ApiEndpointParam {
  name: string
  in: 'path' | 'query' | 'header'
  type: string
  required: boolean
  description: string
  example?: string
}

export interface ApiEndpointDef {
  id: string
  category: ApiEndpointCategory
  method: HttpMethod
  path: string
  summary: string
  description: string
  authRequired: boolean
  parameters: ApiEndpointParam[]
  sampleBody?: Record<string, unknown>
  sampleResponse: Record<string, unknown>
  errorCodes: number[]
}

export interface ApiRequest {
  method: HttpMethod
  path: string
  environment: DevEnvironment
  merchantId: string
  apiKeyId?: string
  headers: Record<string, string>
  query: Record<string, string>
  body?: unknown
}

export interface ApiResponse {
  status: number
  statusText: string
  durationMs: number
  headers: Record<string, string>
  body: unknown
  timestamp: string
  isSimulated: true
}

export interface ApiRequestLog {
  id: string
  method: HttpMethod
  endpoint: string
  merchantId: string
  merchantName: string
  apiKeyId?: string
  environment: DevEnvironment
  status: number
  durationMs: number
  requestHeaders: Record<string, string>
  requestBody?: unknown
  responseBody: unknown
  timestamp: string
  isSimulated: true
}

export type WebhookEventCategory =
  | 'Payment'
  | 'Merchant'
  | 'Gateway'
  | 'Reconciliation'
  | 'Settlement'
  | 'Risk'

export type WebhookEventType =
  | 'payment.created'
  | 'payment.processing'
  | 'payment.success'
  | 'payment.failed'
  | 'payment.refunded'
  | 'merchant.created'
  | 'merchant.updated'
  | 'merchant.verified'
  | 'gateway.healthy'
  | 'gateway.unhealthy'
  | 'gateway.failover'
  | 'reconciliation.completed'
  | 'reconciliation.discrepancy_detected'
  | 'settlement.created'
  | 'settlement.completed'
  | 'settlement.failed'
  | 'risk.high_detected'
  | 'fraud.alert_created'

export type WebhookEndpointStatus = 'Enabled' | 'Disabled'

export interface WebhookEndpoint {
  id: string
  url: string
  description: string
  merchantId: string
  merchantName: string
  environment: DevEnvironment
  subscribedEvents: WebhookEventType[]
  status: WebhookEndpointStatus
  maxRetryAttempts: number
  retryIntervalSec: number
  timeoutMs: number
  /** Simulated placeholder signing secret label — never real */
  signingSecretMasked: string
  createdAt: string
  updatedAt: string
  isSimulated: true
}

export type WebhookDeliveryStatus =
  | 'Pending'
  | 'Queued'
  | 'Delivering'
  | 'Delivered'
  | 'Failed'
  | 'Retrying'
  | 'Cancelled'

export interface WebhookEvent {
  id: string
  type: WebhookEventType
  category: WebhookEventCategory
  merchantId: string
  merchantName: string
  environment: DevEnvironment
  relatedRecordId: string
  payload: Record<string, unknown>
  deliveryStatus: WebhookDeliveryStatus
  timestamp: string
  source: 'app_action' | 'demo_seed' | 'simulator'
  isSimulated: true
}

export interface WebhookDeliveryAttempt {
  attemptNumber: number
  status: 'Success' | 'Failed' | 'Timeout'
  httpStatus: number | null
  durationMs: number
  backoffDelaySec: number
  responseMessage: string
  timestamp: string
}

export interface WebhookDelivery {
  id: string
  eventId: string
  eventType: WebhookEventType
  endpointId: string
  endpointUrl: string
  environment: DevEnvironment
  status: WebhookDeliveryStatus
  maxAttempts: number
  retryIntervalSec: number
  attempts: WebhookDeliveryAttempt[]
  payload: Record<string, unknown>
  lastResponseStatus: number | null
  lastResponseMessage: string
  createdAt: string
  updatedAt: string
  isSimulated: true
}

export interface RateLimitConfiguration {
  id: string
  name: string
  scope: 'global' | 'merchant' | 'api_key'
  targetId: string
  targetLabel: string
  environment: DevEnvironment
  limit: number
  windowMinutes: number
  currentUsage: number
  resetAt: string
  updatedAt: string
}

export interface DeveloperSettings {
  defaultEnvironment: DevEnvironment
  defaultApiVersion: string
  defaultTimeoutMs: number
  defaultMaxRetries: number
  defaultRetryIntervalSec: number
  notifyOnWebhookFailure: boolean
  notifyOnRateLimitWarning: boolean
  notifyOnKeyExpiring: boolean
  updatedAt: string
}

export interface DeveloperAuditEvent {
  id: string
  operator: string
  action: string
  resource: string
  description: string
  timestamp: string
}

export interface ApiErrorDoc {
  code: string
  category: string
  httpStatus: number
  description: string
  possibleCause: string
  resolution: string
  exampleResponse: Record<string, unknown>
}
