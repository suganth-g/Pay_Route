import type {
  ApiEndpointDef,
  ApiErrorDoc,
  ApiKey,
  ApiRequestLog,
  DeveloperAuditEvent,
  DeveloperSettings,
  RateLimitConfiguration,
  WebhookDelivery,
  WebhookEndpoint,
  WebhookEvent,
  WebhookEventCategory,
  WebhookEventType,
} from '../types/developer'

export const WEBHOOK_EVENT_CATALOG: {
  type: WebhookEventType
  category: WebhookEventCategory
  description: string
}[] = [
  { type: 'payment.created', category: 'Payment', description: 'Triggered when a payment intent is created.' },
  { type: 'payment.processing', category: 'Payment', description: 'Triggered when a payment enters gateway processing.' },
  { type: 'payment.success', category: 'Payment', description: 'Triggered when a simulated payment succeeds.' },
  { type: 'payment.failed', category: 'Payment', description: 'Triggered when a simulated payment fails or times out.' },
  { type: 'payment.refunded', category: 'Payment', description: 'Triggered when a refund completes.' },
  { type: 'merchant.created', category: 'Merchant', description: 'Triggered when a merchant is registered.' },
  { type: 'merchant.updated', category: 'Merchant', description: 'Triggered when merchant metadata or status updates.' },
  { type: 'merchant.verified', category: 'Merchant', description: 'Triggered when merchant verification is approved.' },
  { type: 'gateway.healthy', category: 'Gateway', description: 'Triggered when a gateway recovers to Healthy.' },
  { type: 'gateway.unhealthy', category: 'Gateway', description: 'Triggered when a gateway degrades or fails.' },
  { type: 'gateway.failover', category: 'Gateway', description: 'Triggered when routing fails over to a backup gateway.' },
  { type: 'reconciliation.completed', category: 'Reconciliation', description: 'Triggered after a reconciliation run completes.' },
  { type: 'reconciliation.discrepancy_detected', category: 'Reconciliation', description: 'Triggered when an amount/currency/duplicate discrepancy is detected.' },
  { type: 'settlement.created', category: 'Settlement', description: 'Triggered when a settlement record is calculated.' },
  { type: 'settlement.completed', category: 'Settlement', description: 'Triggered when a settlement completes.' },
  { type: 'settlement.failed', category: 'Settlement', description: 'Triggered when a settlement fails.' },
  { type: 'risk.high_detected', category: 'Risk', description: 'Triggered when risk score reaches HIGH/CRITICAL.' },
  { type: 'fraud.alert_created', category: 'Risk', description: 'Triggered when a fraud alert enters the review queue.' },
]

export const INITIAL_DEVELOPER_SETTINGS: DeveloperSettings = {
  defaultEnvironment: 'test',
  defaultApiVersion: 'v1',
  defaultTimeoutMs: 5000,
  defaultMaxRetries: 4,
  defaultRetryIntervalSec: 30,
  notifyOnWebhookFailure: true,
  notifyOnRateLimitWarning: true,
  notifyOnKeyExpiring: true,
  updatedAt: '2026-12-30T09:00:00.000Z',
}

export const INITIAL_API_KEYS: ApiKey[] = [
  {
    id: 'key-sim-001',
    name: 'Sandbox Checkout Key',
    description: 'Simulated test key for local API Explorer and checkout tests.',
    prefix: 'pk_test_sim_',
    maskedValue: 'pk_test_sim_••••••••9a4f',
    environment: 'test',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    status: 'Active',
    createdAt: '2026-12-01T08:00:00.000Z',
    expiresAt: '2027-06-01',
    lastUsedAt: '2026-12-30T10:15:00.000Z',
    isSimulated: true,
  },
  {
    id: 'key-sim-002',
    name: 'CloudPulse Webhook Inspector',
    description: 'Simulated test key for webhook event simulations.',
    prefix: 'pk_test_sim_',
    maskedValue: 'pk_test_sim_••••••••3c8b',
    environment: 'test',
    merchantId: 'MER-102',
    merchantName: 'CloudPulse SaaS',
    status: 'Active',
    createdAt: '2026-12-08T11:30:00.000Z',
    expiresAt: '2027-03-08',
    lastUsedAt: '2026-12-29T16:40:00.000Z',
    isSimulated: true,
  },
  {
    id: 'key-sim-003',
    name: 'Legacy Live Placeholder',
    description: 'Placeholder key only — revoked after rotation demo.',
    prefix: 'pk_live_ph_',
    maskedValue: 'pk_live_ph_••••••••7e11',
    environment: 'live_placeholder',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    status: 'Revoked',
    createdAt: '2026-11-10T09:00:00.000Z',
    expiresAt: '2026-12-31',
    lastUsedAt: '2026-12-15T12:00:00.000Z',
    isSimulated: true,
  },
]

export const INITIAL_WEBHOOK_ENDPOINTS: WebhookEndpoint[] = [
  {
    id: 'wh-ep-001',
    url: 'https://example.com/webhooks/payroute-payments',
    description: 'Simulated payment lifecycle receiver (Apex Retail India).',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    environment: 'test',
    subscribedEvents: ['payment.created', 'payment.success', 'payment.failed', 'payment.refunded'],
    status: 'Enabled',
    maxRetryAttempts: 4,
    retryIntervalSec: 30,
    timeoutMs: 5000,
    signingSecretMasked: 'whsec_sim_••••••••a91d',
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-20T14:00:00.000Z',
    isSimulated: true,
  },
  {
    id: 'wh-ep-002',
    url: 'https://example.com/webhooks/payroute-ops',
    description: 'Simulated settlement, reconciliation, and risk alerts endpoint.',
    merchantId: 'MER-102',
    merchantName: 'CloudPulse SaaS',
    environment: 'test',
    subscribedEvents: [
      'reconciliation.completed',
      'reconciliation.discrepancy_detected',
      'settlement.completed',
      'settlement.failed',
      'fraud.alert_created',
    ],
    status: 'Enabled',
    maxRetryAttempts: 3,
    retryIntervalSec: 60,
    timeoutMs: 4000,
    signingSecretMasked: 'whsec_sim_••••••••4f2c',
    createdAt: '2026-12-05T12:30:00.000Z',
    updatedAt: '2026-12-22T09:15:00.000Z',
    isSimulated: true,
  },
]

export const INITIAL_WEBHOOK_EVENTS: WebhookEvent[] = [
  {
    id: 'evt-sim-1001',
    type: 'payment.success',
    category: 'Payment',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    environment: 'test',
    relatedRecordId: 'TXN-8001',
    payload: {
      event: 'payment.success',
      transactionId: 'TXN-8001',
      merchantId: 'MER-101',
      amountMinor: 1250000,
      currency: 'INR',
      gateway: 'Gateway A',
      simulated: true,
    },
    deliveryStatus: 'Delivered',
    timestamp: '2026-12-30T09:45:00.000Z',
    source: 'demo_seed',
    isSimulated: true,
  },
  {
    id: 'evt-sim-1002',
    type: 'reconciliation.discrepancy_detected',
    category: 'Reconciliation',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    environment: 'test',
    relatedRecordId: 'DISC-3001',
    payload: {
      event: 'reconciliation.discrepancy_detected',
      discrepancyId: 'DISC-3001',
      transactionId: 'TXN-8003',
      differenceMinor: -25000,
      currency: 'INR',
      severity: 'High',
      simulated: true,
    },
    deliveryStatus: 'Failed',
    timestamp: '2026-12-30T08:30:00.000Z',
    source: 'demo_seed',
    isSimulated: true,
  },
  {
    id: 'evt-sim-1003',
    type: 'settlement.completed',
    category: 'Settlement',
    merchantId: 'MER-102',
    merchantName: 'CloudPulse SaaS',
    environment: 'test',
    relatedRecordId: 'STL-5002',
    payload: {
      event: 'settlement.completed',
      settlementId: 'STL-5002',
      netSettlementMinor: 485721,
      currency: 'USD',
      simulated: true,
    },
    deliveryStatus: 'Delivered',
    timestamp: '2026-12-29T18:10:00.000Z',
    source: 'demo_seed',
    isSimulated: true,
  },
  {
    id: 'evt-sim-1004',
    type: 'fraud.alert_created',
    category: 'Risk',
    merchantId: 'MER-102',
    merchantName: 'CloudPulse SaaS',
    environment: 'test',
    relatedRecordId: 'fa-seed-002',
    payload: {
      event: 'fraud.alert_created',
      alertId: 'fa-seed-002',
      riskScore: 100,
      decision: 'BLOCK',
      simulated: true,
    },
    deliveryStatus: 'Queued',
    timestamp: '2026-12-29T14:40:00.000Z',
    source: 'demo_seed',
    isSimulated: true,
  },
]

export const INITIAL_WEBHOOK_DELIVERIES: WebhookDelivery[] = [
  {
    id: 'del-sim-2001',
    eventId: 'evt-sim-1001',
    eventType: 'payment.success',
    endpointId: 'wh-ep-001',
    endpointUrl: 'https://example.com/webhooks/payroute-payments',
    environment: 'test',
    status: 'Delivered',
    maxAttempts: 4,
    retryIntervalSec: 30,
    attempts: [
      {
        attemptNumber: 1,
        status: 'Success',
        httpStatus: 200,
        durationMs: 142,
        backoffDelaySec: 0,
        responseMessage: 'Simulated 200 OK — event acknowledged.',
        timestamp: '2026-12-30T09:45:01.000Z',
      },
    ],
    payload: INITIAL_WEBHOOK_EVENTS[0].payload,
    lastResponseStatus: 200,
    lastResponseMessage: 'Simulated 200 OK — event acknowledged.',
    createdAt: '2026-12-30T09:45:00.000Z',
    updatedAt: '2026-12-30T09:45:01.000Z',
    isSimulated: true,
  },
  {
    id: 'del-sim-2002',
    eventId: 'evt-sim-1002',
    eventType: 'reconciliation.discrepancy_detected',
    endpointId: 'wh-ep-002',
    endpointUrl: 'https://example.com/webhooks/payroute-ops',
    environment: 'test',
    status: 'Failed',
    maxAttempts: 3,
    retryIntervalSec: 60,
    attempts: [
      {
        attemptNumber: 1,
        status: 'Failed',
        httpStatus: 500,
        durationMs: 280,
        backoffDelaySec: 0,
        responseMessage: 'Simulated 500 Internal Server Error.',
        timestamp: '2026-12-30T08:30:01.000Z',
      },
      {
        attemptNumber: 2,
        status: 'Timeout',
        httpStatus: 504,
        durationMs: 4000,
        backoffDelaySec: 60,
        responseMessage: 'Simulated gateway timeout (4000ms).',
        timestamp: '2026-12-30T08:31:05.000Z',
      },
      {
        attemptNumber: 3,
        status: 'Failed',
        httpStatus: 503,
        durationMs: 310,
        backoffDelaySec: 120,
        responseMessage: 'Retries exhausted — manual intervention required.',
        timestamp: '2026-12-30T08:33:05.000Z',
      },
    ],
    payload: INITIAL_WEBHOOK_EVENTS[1].payload,
    lastResponseStatus: 503,
    lastResponseMessage: 'Retries exhausted — manual intervention required.',
    createdAt: '2026-12-30T08:30:00.000Z',
    updatedAt: '2026-12-30T08:33:05.000Z',
    isSimulated: true,
  },
  {
    id: 'del-sim-2003',
    eventId: 'evt-sim-1004',
    eventType: 'fraud.alert_created',
    endpointId: 'wh-ep-002',
    endpointUrl: 'https://example.com/webhooks/payroute-ops',
    environment: 'test',
    status: 'Queued',
    maxAttempts: 3,
    retryIntervalSec: 60,
    attempts: [],
    payload: INITIAL_WEBHOOK_EVENTS[3].payload,
    lastResponseStatus: null,
    lastResponseMessage: 'Queued for simulated delivery.',
    createdAt: '2026-12-29T14:40:00.000Z',
    updatedAt: '2026-12-29T14:40:00.000Z',
    isSimulated: true,
  },
]

export const INITIAL_API_REQUEST_LOGS: ApiRequestLog[] = [
  {
    id: 'req-sim-5001',
    method: 'GET',
    endpoint: '/api/v1/payments',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    apiKeyId: 'key-sim-001',
    environment: 'test',
    status: 200,
    durationMs: 84,
    requestHeaders: { Authorization: 'Bearer pk_test_sim_••••••••9a4f' },
    responseBody: { count: 10, simulated: true },
    timestamp: '2026-12-30T10:15:00.000Z',
    isSimulated: true,
  },
  {
    id: 'req-sim-5002',
    method: 'POST',
    endpoint: '/api/v1/payments',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    apiKeyId: 'key-sim-001',
    environment: 'test',
    status: 201,
    durationMs: 162,
    requestHeaders: { 'Content-Type': 'application/json' },
    requestBody: { amountMinor: 150000, currency: 'INR', paymentMethod: 'UPI' },
    responseBody: { status: 'Payment Successful', simulated: true },
    timestamp: '2026-12-30T09:50:00.000Z',
    isSimulated: true,
  },
  {
    id: 'req-sim-5003',
    method: 'GET',
    endpoint: '/api/v1/gateways/health',
    merchantId: 'MER-102',
    merchantName: 'CloudPulse SaaS',
    apiKeyId: 'key-sim-002',
    environment: 'test',
    status: 200,
    durationMs: 58,
    requestHeaders: { Authorization: 'Bearer pk_test_sim_••••••••3c8b' },
    responseBody: { healthy: 3, degraded: 1, simulated: true },
    timestamp: '2026-12-29T16:40:00.000Z',
    isSimulated: true,
  },
  {
    id: 'req-sim-5004',
    method: 'POST',
    endpoint: '/api/v1/payments/TXN-INVALID/refund',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    apiKeyId: 'key-sim-001',
    environment: 'test',
    status: 404,
    durationMs: 41,
    requestHeaders: { 'Content-Type': 'application/json' },
    requestBody: { amountMinor: 5000, reason: 'Customer request' },
    responseBody: { error: { code: 'RESOURCE_NOT_FOUND', message: 'Payment not found' } },
    timestamp: '2026-12-29T12:12:00.000Z',
    isSimulated: true,
  },
  {
    id: 'req-sim-5005',
    method: 'GET',
    endpoint: '/api/v1/settlements',
    merchantId: 'MER-102',
    merchantName: 'CloudPulse SaaS',
    apiKeyId: 'key-sim-002',
    environment: 'test',
    status: 429,
    durationMs: 19,
    requestHeaders: { Authorization: 'Bearer pk_test_sim_••••••••3c8b' },
    responseBody: { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Simulated quota reached' } },
    timestamp: '2026-12-28T19:05:00.000Z',
    isSimulated: true,
  },
]

export const INITIAL_RATE_LIMITS: RateLimitConfiguration[] = [
  {
    id: 'rl-global-test',
    name: 'Global Test Sandbox Limit',
    scope: 'global',
    targetId: 'GLOBAL',
    targetLabel: 'All Test Requests',
    environment: 'test',
    limit: 100,
    windowMinutes: 15,
    currentUsage: 42,
    resetAt: '2026-12-30T16:00:00.000Z',
    updatedAt: '2026-12-30T09:00:00.000Z',
  },
  {
    id: 'rl-mer-101',
    name: 'Apex Retail API Quota',
    scope: 'merchant',
    targetId: 'MER-101',
    targetLabel: 'Apex Retail India',
    environment: 'test',
    limit: 60,
    windowMinutes: 10,
    currentUsage: 49,
    resetAt: '2026-12-30T15:50:00.000Z',
    updatedAt: '2026-12-30T09:00:00.000Z',
  },
  {
    id: 'rl-key-002',
    name: 'CloudPulse Inspector Key Limit',
    scope: 'api_key',
    targetId: 'key-sim-002',
    targetLabel: 'CloudPulse Webhook Inspector',
    environment: 'test',
    limit: 25,
    windowMinutes: 5,
    currentUsage: 25,
    resetAt: '2026-12-30T15:45:00.000Z',
    updatedAt: '2026-12-29T16:40:00.000Z',
  },
]

export const INITIAL_DEVELOPER_AUDIT_LOGS: DeveloperAuditEvent[] = [
  {
    id: 'daud-001',
    operator: 'DevOps Sandbox Admin',
    action: 'API_KEY_CREATED',
    resource: 'key-sim-001',
    description: 'Generated simulated test API key "Sandbox Checkout Key".',
    timestamp: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'daud-002',
    operator: 'DevOps Sandbox Admin',
    action: 'API_KEY_REVOKED',
    resource: 'key-sim-003',
    description: 'Revoked placeholder live key after simulated rotation.',
    timestamp: '2026-12-15T12:05:00.000Z',
  },
  {
    id: 'daud-003',
    operator: 'Integration Engineer',
    action: 'WEBHOOK_CREATED',
    resource: 'wh-ep-001',
    description: 'Created simulated webhook endpoint for payment lifecycle events.',
    timestamp: '2026-12-02T10:00:00.000Z',
  },
]

export const API_ENDPOINTS_CATALOG: ApiEndpointDef[] = [
  {
    id: 'ep-list-payments',
    category: 'Payments',
    method: 'GET',
    path: '/api/v1/payments',
    summary: 'List Payments',
    description: 'Returns simulated payment transactions from local PayRoute storage.',
    authRequired: true,
    parameters: [
      { name: 'status', in: 'query', type: 'string', required: false, description: 'Filter by lifecycle stage', example: 'Payment Successful' },
      { name: 'limit', in: 'query', type: 'number', required: false, description: 'Max records to return', example: '10' },
    ],
    sampleResponse: { data: [], count: 0, simulated: true },
    errorCodes: [401, 429, 500],
  },
  {
    id: 'ep-get-payment',
    category: 'Payments',
    method: 'GET',
    path: '/api/v1/payments/:id',
    summary: 'Retrieve Payment',
    description: 'Fetches a single simulated payment record by transaction ID.',
    authRequired: true,
    parameters: [
      { name: 'id', in: 'path', type: 'string', required: true, description: 'Transaction ID', example: 'TXN-8001' },
    ],
    sampleResponse: { id: 'TXN-8001', status: 'Payment Successful', amountMinor: 1250000, currency: 'INR', simulated: true },
    errorCodes: [401, 404, 429],
  },
  {
    id: 'ep-create-payment',
    category: 'Payments',
    method: 'POST',
    path: '/api/v1/payments',
    summary: 'Create Simulated Payment',
    description: 'Creates a deterministic simulated payment and records it locally.',
    authRequired: true,
    parameters: [],
    sampleBody: {
      merchantId: 'MER-101',
      merchantName: 'Apex Retail India',
      amountMinor: 150000,
      currency: 'INR',
      paymentMethod: 'UPI',
      outcome: 'Success',
    },
    sampleResponse: { id: 'TXN-SIM-1234', status: 'Payment Successful', simulated: true },
    errorCodes: [400, 401, 429, 502],
  },
  {
    id: 'ep-refund-payment',
    category: 'Payments',
    method: 'POST',
    path: '/api/v1/payments/:id/refund',
    summary: 'Refund Payment',
    description: 'Initiates a simulated full or partial refund for an existing payment.',
    authRequired: true,
    parameters: [
      { name: 'id', in: 'path', type: 'string', required: true, description: 'Transaction ID', example: 'TXN-SIM-1234' },
    ],
    sampleBody: { amountMinor: 50000, refundType: 'Partial', reason: 'Customer request' },
    sampleResponse: { refundId: 'RFD-SIM-101', status: 'Completed', simulated: true },
    errorCodes: [400, 404, 409, 429],
  },
  {
    id: 'ep-list-merchants',
    category: 'Merchants',
    method: 'GET',
    path: '/api/v1/merchants',
    summary: 'List Merchants',
    description: 'Returns registered simulated merchants.',
    authRequired: true,
    parameters: [],
    sampleResponse: { data: [], count: 0, simulated: true },
    errorCodes: [401, 429],
  },
  {
    id: 'ep-get-merchant',
    category: 'Merchants',
    method: 'GET',
    path: '/api/v1/merchants/:id',
    summary: 'Retrieve Merchant',
    description: 'Fetches a single merchant profile by ID.',
    authRequired: true,
    parameters: [{ name: 'id', in: 'path', type: 'string', required: true, description: 'Merchant ID', example: 'MER-101' }],
    sampleResponse: { merchantId: 'MER-101', merchantName: 'Apex Retail India', simulated: true },
    errorCodes: [401, 404, 429],
  },
  {
    id: 'ep-list-gateways',
    category: 'Gateways',
    method: 'GET',
    path: '/api/v1/gateways',
    summary: 'List Gateways',
    description: 'Returns configured payment gateways and priority settings.',
    authRequired: true,
    parameters: [],
    sampleResponse: { data: [], count: 3, simulated: true },
    errorCodes: [401, 429],
  },
  {
    id: 'ep-gateway-health',
    category: 'Gateways',
    method: 'GET',
    path: '/api/v1/gateways/health',
    summary: 'Gateway Health Summary',
    description: 'Returns simulated latency, availability, and circuit breaker states.',
    authRequired: true,
    parameters: [],
    sampleResponse: { healthy: 3, degraded: 0, simulated: true },
    errorCodes: [401, 429, 503],
  },
  {
    id: 'ep-list-recon',
    category: 'Reconciliation',
    method: 'GET',
    path: '/api/v1/reconciliation',
    summary: 'List Reconciliation Records',
    description: 'Returns Phase 8 simulated reconciliation records and summary.',
    authRequired: true,
    parameters: [{ name: 'status', in: 'query', type: 'string', required: false, description: 'Filter by reconciliation status', example: 'Matched' }],
    sampleResponse: { data: [], accuracyPercent: 75, simulated: true },
    errorCodes: [401, 429],
  },
  {
    id: 'ep-list-settlements',
    category: 'Reconciliation',
    method: 'GET',
    path: '/api/v1/settlements',
    summary: 'List Settlements',
    description: 'Returns Phase 8 simulated settlement records with fee breakdowns.',
    authRequired: true,
    parameters: [{ name: 'status', in: 'query', type: 'string', required: false, description: 'Filter by settlement status', example: 'Completed' }],
    sampleResponse: { data: [], count: 8, simulated: true },
    errorCodes: [401, 429],
  },
  {
    id: 'ep-list-webhooks',
    category: 'Webhooks',
    method: 'GET',
    path: '/api/v1/webhooks',
    summary: 'List Webhook Endpoints',
    description: 'Returns configured simulated webhook endpoints.',
    authRequired: true,
    parameters: [],
    sampleResponse: { data: [], count: 2, simulated: true },
    errorCodes: [401, 429],
  },
  {
    id: 'ep-create-webhook',
    category: 'Webhooks',
    method: 'POST',
    path: '/api/v1/webhooks',
    summary: 'Create Webhook Endpoint',
    description: 'Registers a simulated webhook endpoint configuration locally.',
    authRequired: true,
    parameters: [],
    sampleBody: {
      url: 'https://example.com/webhooks/orders',
      description: 'Order status listener',
      merchantId: 'MER-101',
      subscribedEvents: ['payment.success', 'payment.failed'],
    },
    sampleResponse: { id: 'wh-ep-new', status: 'Enabled', simulated: true },
    errorCodes: [400, 401, 429],
  },
]

export const API_ERROR_CATALOG: ApiErrorDoc[] = [
  {
    code: 'AUTHENTICATION_REQUIRED',
    category: 'Authentication errors',
    httpStatus: 401,
    description: 'Missing or invalid simulated API key.',
    possibleCause: 'Authorization header omitted or key was revoked.',
    resolution: 'Provide an active simulated test key in the Authorization header.',
    exampleResponse: { error: { code: 'AUTHENTICATION_REQUIRED', message: 'Valid simulated API key required.' } },
  },
  {
    code: 'FORBIDDEN_ENVIRONMENT',
    category: 'Authorization errors',
    httpStatus: 403,
    description: 'Key does not have access to the requested resource or environment.',
    possibleCause: 'Using a revoked or live-placeholder key against a test route.',
    resolution: 'Switch to an active test sandbox key.',
    exampleResponse: { error: { code: 'FORBIDDEN_ENVIRONMENT', message: 'Action not permitted in this environment.' } },
  },
  {
    code: 'VALIDATION_ERROR',
    category: 'Validation errors',
    httpStatus: 400,
    description: 'Request payload or query parameters failed validation.',
    possibleCause: 'Missing required fields, invalid URL, or non-positive amount.',
    resolution: 'Check the endpoint parameter docs and supply valid JSON.',
    exampleResponse: { error: { code: 'VALIDATION_ERROR', message: 'amountMinor must be greater than zero.' } },
  },
  {
    code: 'RESOURCE_NOT_FOUND',
    category: 'Resource not found',
    httpStatus: 404,
    description: 'No matching payment, merchant, or webhook record exists.',
    possibleCause: 'Invalid ID or record was cleared from local storage.',
    resolution: 'Query the corresponding list endpoint to obtain a valid ID.',
    exampleResponse: { error: { code: 'RESOURCE_NOT_FOUND', message: 'Requested resource was not found.' } },
  },
  {
    code: 'DUPLICATE_REQUEST',
    category: 'Duplicate request',
    httpStatus: 409,
    description: 'A conflicting or duplicate reference ID already exists.',
    possibleCause: 'Retrying a create operation with the same idempotency reference.',
    resolution: 'Provide a unique reference ID or inspect the existing record.',
    exampleResponse: { error: { code: 'DUPLICATE_REQUEST', message: 'Reference ID already processed.' } },
  },
  {
    code: 'RATE_LIMIT_EXCEEDED',
    category: 'Rate limit exceeded',
    httpStatus: 429,
    description: 'Simulated request quota for the current window was exceeded.',
    possibleCause: 'Exceeded configured merchant, key, or global rate limit.',
    resolution: 'Wait for window reset or reset usage in Rate Limits.',
    exampleResponse: { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many simulated requests (HTTP 429).' } },
  },
  {
    code: 'GATEWAY_UNAVAILABLE',
    category: 'Gateway unavailable',
    httpStatus: 503,
    description: 'All eligible simulated gateways are unavailable or circuit-open.',
    possibleCause: 'Gateways marked Offline/Maintenance or Circuit Breaker OPEN.',
    resolution: 'Inspect Gateway Health and Circuit Breaker management.',
    exampleResponse: { error: { code: 'GATEWAY_UNAVAILABLE', message: 'No eligible gateway available.' } },
  },
  {
    code: 'PAYMENT_FAILED',
    category: 'Payment failed',
    httpStatus: 402,
    description: 'Simulated payment authorization was declined.',
    possibleCause: 'Issuer decline selected or risk check blocked the transaction.',
    resolution: 'Retry with another method or inspect Risk & Fraud alerts.',
    exampleResponse: { error: { code: 'PAYMENT_FAILED', message: 'Simulated issuer decline.' } },
  },
  {
    code: 'WEBHOOK_DELIVERY_FAILED',
    category: 'Webhook delivery failed',
    httpStatus: 502,
    description: 'Simulated webhook endpoint returned 5xx or timed out.',
    possibleCause: 'Simulated failure/timeout outcome triggered or retries exhausted.',
    resolution: 'Inspect attempt history and trigger a manual retry.',
    exampleResponse: { error: { code: 'WEBHOOK_DELIVERY_FAILED', message: 'Retries exhausted for endpoint.' } },
  },
  {
    code: 'INTERNAL_SIMULATION_ERROR',
    category: 'Internal simulation error',
    httpStatus: 500,
    description: 'Unexpected error inside local API simulation handler.',
    possibleCause: 'Malformed JSON body or unexpected runtime input.',
    resolution: 'Reset request payload and retry in the API Explorer.',
    exampleResponse: { error: { code: 'INTERNAL_SIMULATION_ERROR', message: 'Unexpected simulation error.' } },
  },
]

export type SdkLanguage = 'JavaScript' | 'TypeScript' | 'Java' | 'Python'
export type SdkUseCase = 'create_payment' | 'get_payment' | 'refund_payment' | 'verify_webhook'

export const SDK_SNIPPETS: Record<SdkLanguage, Record<SdkUseCase, string>> = {
  JavaScript: {
    create_payment: `// Illustrative example only — not a live production SDK
const res = await fetch('https://api.payroute.example/api/v1/payments', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer pk_test_sim_YOUR_KEY',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    merchantId: 'MER-101',
    amountMinor: 150000,
    currency: 'INR',
    paymentMethod: 'UPI',
  }),
});
const payment = await res.json();
console.log(payment);`,
    get_payment: `// Illustrative example only
const res = await fetch('https://api.payroute.example/api/v1/payments/TXN-8001', {
  headers: { 'Authorization': 'Bearer pk_test_sim_YOUR_KEY' },
});
const payment = await res.json();
console.log(payment);`,
    refund_payment: `// Illustrative example only
const res = await fetch('https://api.payroute.example/api/v1/payments/TXN-8001/refund', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer pk_test_sim_YOUR_KEY',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ amountMinor: 50000, refundType: 'Partial', reason: 'Return' }),
});
console.log(await res.json());`,
    verify_webhook: `// Illustrative HMAC-SHA256 verification example (server-side only in real apps)
import crypto from 'node:crypto';
const expected = crypto
  .createHmac('sha256', process.env.WEBHOOK_SECRET)
  .update(\`\${timestamp}.\${rawBody}\`)
  .digest('hex');
const isValid = expected === signatureHeader;`,
  },
  TypeScript: {
    create_payment: `// Illustrative TypeScript example only
interface CreatePaymentRequest {
  merchantId: string;
  amountMinor: number;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  paymentMethod: 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking' | 'Wallet';
}
const payload: CreatePaymentRequest = {
  merchantId: 'MER-101',
  amountMinor: 150000,
  currency: 'INR',
  paymentMethod: 'UPI',
};
const res = await fetch('https://api.payroute.example/api/v1/payments', {
  method: 'POST',
  headers: { Authorization: 'Bearer pk_test_sim_YOUR_KEY', 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});`,
    get_payment: `// Illustrative TypeScript example only
const res = await fetch('https://api.payroute.example/api/v1/payments/TXN-8001', {
  headers: { Authorization: 'Bearer pk_test_sim_YOUR_KEY' },
});
const data: Record<string, unknown> = await res.json();`,
    refund_payment: `// Illustrative TypeScript example only
const res = await fetch('https://api.payroute.example/api/v1/payments/TXN-8001/refund', {
  method: 'POST',
  headers: { Authorization: 'Bearer pk_test_sim_YOUR_KEY', 'Content-Type': 'application/json' },
  body: JSON.stringify({ amountMinor: 50000, refundType: 'Partial', reason: 'Damaged item' }),
});`,
    verify_webhook: `// Illustrative TypeScript verification example (perform on your backend)
import { createHmac, timingSafeEqual } from 'node:crypto';
export function verify(rawBody: string, ts: string, sig: string, secret: string): boolean {
  const mac = createHmac('sha256', secret).update(\`\${ts}.\${rawBody}\`).digest('hex');
  return timingSafeEqual(Buffer.from(mac), Buffer.from(sig));
}`,
  },
  Java: {
    create_payment: `// Illustrative Java 17+ HttpClient example only
HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("https://api.payroute.example/api/v1/payments"))
    .header("Authorization", "Bearer pk_test_sim_YOUR_KEY")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(
        "{\\"merchantId\\":\\"MER-101\\",\\"amountMinor\\":150000,\\"currency\\":\\"INR\\"}"
    ))
    .build();
HttpResponse<String> res = HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString());`,
    get_payment: `// Illustrative Java example only
HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("https://api.payroute.example/api/v1/payments/TXN-8001"))
    .header("Authorization", "Bearer pk_test_sim_YOUR_KEY")
    .GET()
    .build();`,
    refund_payment: `// Illustrative Java example only
HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("https://api.payroute.example/api/v1/payments/TXN-8001/refund"))
    .header("Authorization", "Bearer pk_test_sim_YOUR_KEY")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString("{\\"amountMinor\\":50000,\\"refundType\\":\\"Partial\\"}"))
    .build();`,
    verify_webhook: `// Illustrative Java HMAC-SHA256 verification example
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
byte[] digest = mac.doFinal((timestamp + "." + rawBody).getBytes(StandardCharsets.UTF_8));`,
  },
  Python: {
    create_payment: `# Illustrative Python example only — not a live SDK
import requests

res = requests.post(
    "https://api.payroute.example/api/v1/payments",
    headers={"Authorization": "Bearer pk_test_sim_YOUR_KEY"},
    json={"merchantId": "MER-101", "amountMinor": 150000, "currency": "INR", "paymentMethod": "UPI"},
)
print(res.json())`,
    get_payment: `# Illustrative Python example only
import requests

res = requests.get(
    "https://api.payroute.example/api/v1/payments/TXN-8001",
    headers={"Authorization": "Bearer pk_test_sim_YOUR_KEY"},
)
print(res.json())`,
    refund_payment: `# Illustrative Python example only
import requests

res = requests.post(
    "https://api.payroute.example/api/v1/payments/TXN-8001/refund",
    headers={"Authorization": "Bearer pk_test_sim_YOUR_KEY"},
    json={"amountMinor": 50000, "refundType": "Partial", "reason": "Customer request"},
)
print(res.json())`,
    verify_webhook: `# Illustrative Python HMAC-SHA256 verification example
import hmac, hashlib

expected = hmac.new(secret.encode(), f"{timestamp}.{raw_body}".encode(), hashlib.sha256).hexdigest()
is_valid = hmac.compare_digest(expected, signature_header)`,
  },
}
