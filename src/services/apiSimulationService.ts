import type {
  ApiRequest,
  ApiResponse,
  CurrencyCode,
  SimulationPaymentMethod,
} from '../types'
import {
  createSimulatedPayment,
  getTransactionById,
  getTransactions,
} from './simulationService'
import { initiateSimulatedRefund } from './refundService'
import { getMerchantById, getMerchants } from './merchantService'
import { getGateways } from './gatewayService'
import { getReconciliationRecords, getReconciliationSummary } from './reconciliationService'
import { getSettlements } from './settlementService'
import { createWebhookEndpoint, getWebhookEndpoints } from './webhookService'
import { appendApiLog } from './apiLogService'
import { checkAndConsumeRateLimit } from './rateLimitSimulationService'
import { touchApiKeyLastUsed } from './developerApiKeyService'

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  400: 'Bad Request',
  401: 'Unauthorized',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
}

function buildResponse(
  req: ApiRequest,
  status: number,
  body: unknown,
  durationMs: number,
  merchantName: string
): ApiResponse {
  const timestamp = new Date().toISOString()
  appendApiLog({
    method: req.method,
    endpoint: req.path,
    merchantId: req.merchantId,
    merchantName,
    apiKeyId: req.apiKeyId,
    environment: req.environment,
    status,
    durationMs,
    requestHeaders: req.headers,
    requestBody: req.body,
    responseBody: body,
  })
  if (req.apiKeyId) {
    touchApiKeyLastUsed(req.apiKeyId)
  }
  return {
    status,
    statusText: STATUS_TEXT[status] ?? 'OK',
    durationMs,
    headers: {
      'content-type': 'application/json',
      'x-payroute-simulated': 'true',
      'x-payroute-env': req.environment,
    },
    body,
    timestamp,
    isSimulated: true,
  }
}

/**
 * Executes a local simulated API request using existing PayRoute services.
 * Never performs external HTTP calls.
 */
export function executeSimulatedApiRequest(req: ApiRequest): ApiResponse {
  const started = Date.now()
  const merchantName =
    getMerchantById(req.merchantId)?.merchantName ?? req.merchantId ?? 'Sandbox Merchant'

  // Rate limit simulation check
  const rl = checkAndConsumeRateLimit({
    merchantId: req.merchantId,
    apiKeyId: req.apiKeyId,
  })
  if (!rl.allowed) {
    return buildResponse(
      req,
      429,
      {
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Simulated rate limit exceeded for "${rl.breachedRule?.name}".`,
          simulated: true,
        },
      },
      Math.max(12, Date.now() - started + 15),
      merchantName
    )
  }

  const path = req.path.trim()
  const dur = Math.max(35, Date.now() - started + 48 + Math.floor(Math.random() * 80))

  // Payments
  if (req.method === 'GET' && path === '/api/v1/payments') {
    const all = getTransactions({
      status: (req.query.status as 'ALL') || 'ALL',
    })
    const limit = Number(req.query.limit) || all.length
    const data = all.slice(0, Math.max(1, limit))
    return buildResponse(req, 200, { data, count: data.length, simulated: true }, dur, merchantName)
  }

  if (req.method === 'GET' && path.startsWith('/api/v1/payments/')) {
    const id = path.replace('/api/v1/payments/', '').trim()
    const txn = getTransactionById(id)
    if (!txn) {
      return buildResponse(
        req,
        404,
        { error: { code: 'RESOURCE_NOT_FOUND', message: `Payment "${id}" not found.` } },
        dur,
        merchantName
      )
    }
    return buildResponse(req, 200, { data: txn, simulated: true }, dur, merchantName)
  }

  if (req.method === 'POST' && path === '/api/v1/payments') {
    const payload = (req.body ?? {}) as Record<string, unknown>
    const amountMinor = Number(payload.amountMinor)
    if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
      return buildResponse(
        req,
        400,
        { error: { code: 'VALIDATION_ERROR', message: 'amountMinor must be greater than zero.' } },
        dur,
        merchantName
      )
    }
    const result = createSimulatedPayment({
      referenceId: String(payload.referenceId ?? `REF-API-${Date.now().toString().slice(-5)}`),
      merchantId: String(payload.merchantId ?? req.merchantId),
      merchantName: String(payload.merchantName ?? merchantName),
      amountMinor: Math.round(amountMinor),
      currency: (payload.currency as CurrencyCode) ?? 'INR',
      paymentMethod: (payload.paymentMethod as SimulationPaymentMethod) ?? 'UPI',
      preferredGateway: 'AUTO',
      outcome: (payload.outcome as 'Success' | 'Failure' | 'Pending' | 'Timeout') ?? 'Success',
    })
    return buildResponse(req, 201, { data: result.transaction, simulated: true }, dur, merchantName)
  }

  if (req.method === 'POST' && /^\/api\/v1\/payments\/[^/]+\/refund$/.test(path)) {
    const id = path.split('/')[4]
    const payload = (req.body ?? {}) as Record<string, unknown>
    const res = initiateSimulatedRefund({
      transactionId: id,
      refundAmountMinor: Number(payload.amountMinor ?? 0),
      refundType: payload.refundType === 'Full' ? 'Full' : 'Partial',
      reason: String(payload.reason ?? 'API Explorer simulated refund'),
    })
    if (!res.success) {
      return buildResponse(
        req,
        400,
        { error: { code: 'VALIDATION_ERROR', message: res.error ?? 'Refund rejected.' } },
        dur,
        merchantName
      )
    }
    return buildResponse(req, 201, { data: res.refund, simulated: true }, dur, merchantName)
  }

  // Merchants
  if (req.method === 'GET' && path === '/api/v1/merchants') {
    const data = getMerchants()
    return buildResponse(req, 200, { data, count: data.length, simulated: true }, dur, merchantName)
  }
  if (req.method === 'GET' && path.startsWith('/api/v1/merchants/')) {
    const id = path.replace('/api/v1/merchants/', '').trim()
    const m = getMerchantById(id)
    if (!m) {
      return buildResponse(
        req,
        404,
        { error: { code: 'RESOURCE_NOT_FOUND', message: `Merchant "${id}" not found.` } },
        dur,
        merchantName
      )
    }
    return buildResponse(req, 200, { data: m, simulated: true }, dur, merchantName)
  }

  // Gateways
  if (req.method === 'GET' && path === '/api/v1/gateways') {
    const data = getGateways()
    return buildResponse(req, 200, { data, count: data.length, simulated: true }, dur, merchantName)
  }
  if (req.method === 'GET' && path === '/api/v1/gateways/health') {
    const gws = getGateways()
    return buildResponse(
      req,
      200,
      {
        healthy: gws.filter((g) => g.status === 'Active').length,
        degraded: gws.filter((g) => g.status === 'Degraded').length,
        failed: gws.filter((g) => g.status === 'Failed').length,
        gateways: gws.map((g) => ({
          id: g.id,
          name: g.name,
          status: g.status,
          successRate: g.successRate,
          avgLatencyMs: g.avgLatencyMs,
          circuitBreaker: g.circuitBreaker,
        })),
        simulated: true,
      },
      dur,
      merchantName
    )
  }

  // Reconciliation & Settlements
  if (req.method === 'GET' && path === '/api/v1/reconciliation') {
    const all = getReconciliationRecords()
    const filtered = req.query.status
      ? all.filter((r) => r.status === req.query.status)
      : all
    return buildResponse(
      req,
      200,
      { summary: getReconciliationSummary(filtered), data: filtered, simulated: true },
      dur,
      merchantName
    )
  }
  if (req.method === 'GET' && path === '/api/v1/settlements') {
    const all = getSettlements()
    const filtered = req.query.status
      ? all.filter((s) => s.status === req.query.status)
      : all
    return buildResponse(
      req,
      200,
      { count: filtered.length, data: filtered, simulated: true },
      dur,
      merchantName
    )
  }

  // Webhooks
  if (req.method === 'GET' && path === '/api/v1/webhooks') {
    const data = getWebhookEndpoints()
    return buildResponse(req, 200, { data, count: data.length, simulated: true }, dur, merchantName)
  }
  if (req.method === 'POST' && path === '/api/v1/webhooks') {
    const payload = (req.body ?? {}) as Record<string, unknown>
    const created = createWebhookEndpoint({
      url: String(payload.url ?? ''),
      description: String(payload.description ?? 'Created via API Explorer'),
      merchantId: String(payload.merchantId ?? req.merchantId),
      merchantName,
      environment: req.environment,
      subscribedEvents: Array.isArray(payload.subscribedEvents)
        ? (payload.subscribedEvents as [])
        : ['payment.success'],
      maxRetryAttempts: 4,
      retryIntervalSec: 30,
      timeoutMs: 5000,
    })
    if (!created.success) {
      return buildResponse(
        req,
        400,
        { error: { code: 'VALIDATION_ERROR', message: created.error } },
        dur,
        merchantName
      )
    }
    return buildResponse(req, 201, { data: created.endpoint, simulated: true }, dur, merchantName)
  }

  return buildResponse(
    req,
    404,
    { error: { code: 'RESOURCE_NOT_FOUND', message: `Unsupported route: ${req.method} ${path}` } },
    dur,
    merchantName
  )
}
