import assert from 'node:assert/strict'
import {
  createApiKey,
  getApiKeys,
  regenerateApiKey,
  revokeApiKey,
} from '../src/services/developerApiKeyService'
import { executeSimulatedApiRequest } from '../src/services/apiSimulationService'
import {
  checkAndConsumeRateLimit,
  getRateLimits,
  resetRateLimitUsage,
  updateRateLimit,
} from '../src/services/rateLimitSimulationService'
import {
  createWebhookEndpoint,
  deleteWebhookEndpoint,
  getWebhookEndpoints,
  toggleWebhookEndpoint,
  validateWebhookUrl,
} from '../src/services/webhookService'
import {
  generateWebhookEvent,
  getWebhookEvents,
} from '../src/services/webhookEventService'
import {
  calculateBackoffDelaySec,
} from '../src/services/webhookRetryService'
import {
  cancelWebhookDelivery,
  getWebhookDeliveries,
  retryWebhookDelivery,
  simulateWebhookDelivery,
} from '../src/services/webhookDeliveryService'
import {
  generateDemoSigningSecret,
  signPayloadDemo,
  validateTimestampWindow,
  verifySignatureDemo,
} from '../src/services/webhookSignatureService'
import {
  apiLogsToCsv,
  getApiLogs,
} from '../src/services/apiLogService'
import { getDeveloperAuditLogs } from '../src/services/developerAuditService'

function setupMockWindow() {
  const store = new Map<string, string>()
  const mockStorage: Storage = {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
  ;(globalThis as unknown as { window: { localStorage: Storage } }).window = {
    localStorage: mockStorage,
  }
}

let passed = 0
let failed = 0

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    setupMockWindow()
    await fn()
    passed += 1
    console.log(`PASS: ${name}`)
  } catch (err) {
    failed += 1
    console.error(`FAIL: ${name}`)
    console.error(err)
  }
}

await test('API key creation masks persisted value, supports revoke and regenerate', () => {
  const res = createApiKey({
    name: 'Unit Test Key',
    description: 'Testing key masking',
    environment: 'test',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    expiresAt: '2027-12-31',
  })
  assert.equal(res.success, true)
  assert.ok(res.revealOnceValue?.startsWith('pk_test_sim_'))
  assert.ok(res.key?.maskedValue.includes('••••••••'))
  assert.notEqual(res.key?.maskedValue, res.revealOnceValue)

  const revoked = revokeApiKey(res.key!.id)
  assert.equal(revoked?.status, 'Revoked')

  const regen = regenerateApiKey(res.key!.id)
  assert.equal(regen?.key.status, 'Active')
  assert.notEqual(regen?.revealOnceValue, res.revealOnceValue)
  assert.ok(getDeveloperAuditLogs().some((a) => a.action === 'API_KEY_REGENERATED'))
  assert.ok(getApiKeys().some((k) => k.id === res.key!.id))
})

await test('API Explorer simulation executes routes, validates input, and logs requests', () => {
  const ok = executeSimulatedApiRequest({
    method: 'POST',
    path: '/api/v1/payments',
    environment: 'test',
    merchantId: 'MER-101',
    headers: { 'Content-Type': 'application/json' },
    query: {},
    body: { amountMinor: 250000, currency: 'INR', paymentMethod: 'UPI', outcome: 'Success' },
  })
  assert.equal(ok.status, 201)

  const bad = executeSimulatedApiRequest({
    method: 'POST',
    path: '/api/v1/payments',
    environment: 'test',
    merchantId: 'MER-101',
    headers: { 'Content-Type': 'application/json' },
    query: {},
    body: { amountMinor: -100 },
  })
  assert.equal(bad.status, 400)

  const missing = executeSimulatedApiRequest({
    method: 'GET',
    path: '/api/v1/payments/TXN-NOPE',
    environment: 'test',
    merchantId: 'MER-101',
    headers: {},
    query: {},
  })
  assert.equal(missing.status, 404)
  assert.match(apiLogsToCsv(getApiLogs()), /^Request ID,/)
})

await test('Rate limiting simulator triggers HTTP 429 and resets usage', () => {
  const rule = getRateLimits().find((r) => r.scope === 'api_key')!
  assert.equal(rule.currentUsage >= rule.limit, true)
  const blocked = checkAndConsumeRateLimit({ apiKeyId: rule.targetId })
  assert.equal(blocked.allowed, false)

  resetRateLimitUsage(rule.id)
  const updated = updateRateLimit(rule.id, { limit: 10, windowMinutes: 5 })
  assert.equal(updated.success, true)
  const allowed = checkAndConsumeRateLimit({ apiKeyId: rule.targetId })
  assert.equal(allowed.allowed, true)
})

await test('Webhook CRUD validates URLs and event generation works', () => {
  assert.ok(validateWebhookUrl('not-a-url'))
  const created = createWebhookEndpoint({
    url: 'https://example.com/webhooks/unit',
    description: 'Unit test endpoint',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    environment: 'test',
    subscribedEvents: ['payment.success'],
    maxRetryAttempts: 3,
    retryIntervalSec: 30,
    timeoutMs: 3000,
  })
  assert.equal(created.success, true)
  const toggled = toggleWebhookEndpoint(created.endpoint!.id)
  assert.equal(toggled?.status, 'Disabled')
  assert.equal(deleteWebhookEndpoint(created.endpoint!.id), true)
  assert.ok(!getWebhookEndpoints().some((e) => e.id === created.endpoint!.id))

  const ev = generateWebhookEvent({
    type: 'settlement.completed',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
  })
  assert.ok(getWebhookEvents().some((e) => e.id === ev.id))
})

await test('Webhook retry backoff, exhaustion, manual retry, and cancel work', () => {
  assert.equal(calculateBackoffDelaySec(1, 30), 0)
  assert.equal(calculateBackoffDelaySec(2, 30), 30)
  assert.equal(calculateBackoffDelaySec(3, 30), 60)
  assert.equal(calculateBackoffDelaySec(4, 30), 120)

  const ev = getWebhookEvents()[0]
  const ep = getWebhookEndpoints()[0]
  const sim = simulateWebhookDelivery({ eventId: ev.id, endpointId: ep.id, outcome: 'Failed' })
  assert.equal(sim.success, true)
  assert.equal(sim.delivery?.status, 'Retrying')

  const cancelled = cancelWebhookDelivery(sim.delivery!.id)
  assert.equal(cancelled.success, true)
  assert.equal(cancelled.delivery?.status, 'Cancelled')

  const failedExisting = getWebhookDeliveries().find((d) => d.status === 'Failed')!
  const recovered = retryWebhookDelivery(failedExisting.id, 'Success', true)
  assert.equal(recovered.success, true)
  assert.equal(recovered.delivery?.status, 'Delivered')
})

await test('Webhook signature verification and replay detection work', async () => {
  const { fullDemoSecret } = generateDemoSigningSecret()
  const payload = JSON.stringify({ event: 'payment.success', amountMinor: 1000 })
  const nowSec = Math.floor(Date.now() / 1000)
  const sig = await signPayloadDemo(payload, nowSec, fullDemoSecret)

  const ok = await verifySignatureDemo({
    payload,
    timestampSec: nowSec,
    secret: fullDemoSecret,
    providedSignature: sig,
    nowSec,
  })
  assert.equal(ok.signatureMatch, true)
  assert.equal(ok.timestampValid, true)

  const stale = validateTimestampWindow(nowSec - 900, 300, nowSec)
  assert.equal(stale.valid, false)

  const tampered = await verifySignatureDemo({
    payload: JSON.stringify({ event: 'payment.success', amountMinor: 999999 }),
    timestampSec: nowSec,
    secret: fullDemoSecret,
    providedSignature: sig,
    nowSec,
  })
  assert.equal(tampered.signatureMatch, false)
})

console.log(`\nDeveloper Portal Test Summary: ${passed} passed, ${failed} failed`)
if (failed > 0) {
  process.exit(1)
}
