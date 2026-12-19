import assert from 'node:assert/strict'
import { getLifecycleCategory, ALL_LIFECYCLE_STAGES } from '../src/utils/lifecycleHelpers'
import { paginateRecords } from '../src/utils/tableHelpers'
import { validateRoutingRule } from '../src/utils/routingRuleValidation'
import {
  filterGatewayMetrics,
  filterTransactionsForAnalytics,
} from '../src/utils/analyticsHelpers'
import {
  safeReadArray,
  safeReadObject,
} from '../src/utils/storageHelpers'
import {
  createSimulatedPayment,
  getTransactions,
  updateTransactionStatus,
} from '../src/services/simulationService'
import {
  getRefunds,
  initiateSimulatedRefund,
  validateRefundRequest,
} from '../src/services/refundService'
import {
  createGateway,
  deleteGateway,
  getGateways,
  validateGatewayInput,
  validateEnabledWeights,
} from '../src/services/gatewayService'
import {
  createRoutingRule,
  deleteRoutingRule,
  duplicateRoutingRule,
  evaluateRoutingRules,
  getRoutingRules,
  updateRoutingRule,
} from '../src/services/routingRulesEngine'
import { simulateIntelligentRouting } from '../src/services/routingEngine'
import {
  getAppSettings,
  resetAppSettings,
  saveAppSettings,
} from '../src/services/settingsService'
import { submitLoginPlaceholder } from '../src/services/authService'
import { submitMerchantOnboarding } from '../src/services/merchantOnboardingService'
import { reviewMerchantApplication } from '../src/services/merchantVerificationService'
import {
  createDefaultMerchantConfig,
  saveMerchantPaymentConfig,
  saveMerchantRoutingConfig,
} from '../src/services/merchantConfigurationService'
import {
  assignMerchantToGroup,
  createMerchantGroup,
  getMerchantGroups,
} from '../src/services/merchantGroupService'
import {
  buildMerchantAnalyticsCsv,
  getMerchantAnalytics,
} from '../src/services/merchantAnalyticsService'
import { getMerchantAuditLogs } from '../src/services/merchantAuditService'
import {
  getMerchantById,
  transitionMerchantStatus,
} from '../src/services/merchantService'
import { filterRecordsByTenant } from '../src/utils/tenantContext'
import {
  getRoutingHistory,
  saveRoutingEngineSettings,
} from '../src/services/routingHistoryService'
import {
  probeHalfOpenGateway,
  transitionCircuitBreaker,
} from '../src/services/failoverEngine'
import { getGatewayById } from '../src/services/gatewayService'
import { INITIAL_MANAGED_GATEWAYS } from '../src/data/phase5MockData'

// Provide a clean in-memory localStorage mock for Node test execution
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
  return mockStorage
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

// 1. Payment lifecycle transitions & color categories
test('Lifecycle stages map to expected status categories', () => {
  assert.equal(ALL_LIFECYCLE_STAGES.length, 11)
  assert.equal(getLifecycleCategory('Payment Successful'), 'success')
  assert.equal(getLifecycleCategory('Refund Completed'), 'success')
  assert.equal(getLifecycleCategory('Payment Failed'), 'failed')
  assert.equal(getLifecycleCategory('Payment Timeout'), 'failed')
  assert.equal(getLifecycleCategory('Payment Pending'), 'pending')
  assert.equal(getLifecycleCategory('Payment Processing'), 'processing')
  assert.equal(getLifecycleCategory('Payment Reversed'), 'reversed')
  assert.equal(getLifecycleCategory('UnknownStage'), 'unknown')
})

// 2. Payment simulation outcomes (Success, Failure, Pending, Timeout)
test('Payment simulation creates deterministic outcomes and persists to localStorage', () => {
  const outcomes = [
    ['Success', 'Payment Successful'],
    ['Failure', 'Payment Failed'],
    ['Pending', 'Payment Pending'],
    ['Timeout', 'Payment Timeout'],
  ] as const

  for (const [outcome, expectedStage] of outcomes) {
    const res = createSimulatedPayment({
      referenceId: `REF-TEST-${outcome}`,
      merchantId: 'MER-101',
      merchantName: 'Apex Retail India',
      amountMinor: 150000,
      currency: 'INR',
      paymentMethod: 'UPI',
      preferredGateway: 'AUTO',
      outcome,
    })
    assert.equal(res.transaction.status, expectedStage)
    assert.equal(res.transaction.isSimulated, true)
    assert.ok(res.transaction.lifecycleTimeline.length >= 5)
  }

  const stored = getTransactions()
  assert.ok(stored.some((t) => t.referenceId === 'REF-TEST-Success'))
  assert.ok(stored.some((t) => t.referenceId === 'REF-TEST-Timeout'))
})

// 3. Refund calculations & validation
test('Refund validation prevents invalid, excessive, failed, and duplicate full refunds', () => {
  const successTxn = createSimulatedPayment({
    referenceId: 'REF-RFD-OK',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    amountMinor: 100000,
    currency: 'INR',
    paymentMethod: 'UPI',
    preferredGateway: 'Gateway A',
    outcome: 'Success',
  }).transaction

  assert.match(validateRefundRequest(successTxn, 0) ?? '', /greater than zero/)
  assert.match(validateRefundRequest(successTxn, 150000) ?? '', /exceed/)

  // Partial refund 40000 -> remaining 60000
  const r1 = initiateSimulatedRefund({
    transactionId: successTxn.id,
    refundAmountMinor: 40000,
    refundType: 'Partial',
    reason: 'Partial return',
  })
  assert.equal(r1.success, true)

  // Exceeding remaining 60000 should fail
  const rExceed = initiateSimulatedRefund({
    transactionId: successTxn.id,
    refundAmountMinor: 70000,
    refundType: 'Partial',
    reason: 'Too much',
  })
  assert.equal(rExceed.success, false)

  // Remaining 60000 succeeds
  const r2 = initiateSimulatedRefund({
    transactionId: successTxn.id,
    refundAmountMinor: 60000,
    refundType: 'Full',
    reason: 'Rest of order',
  })
  assert.equal(r2.success, true)

  // Duplicate full refund rejected
  const rDup = initiateSimulatedRefund({
    transactionId: successTxn.id,
    refundAmountMinor: 100,
    refundType: 'Partial',
    reason: 'Duplicate attempt',
  })
  assert.equal(rDup.success, false)
  assert.match(rDup.error ?? '', /fully refunded/)

  // Failed transaction cannot be refunded
  const failedTxn = createSimulatedPayment({
    referenceId: 'REF-RFD-FAIL',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    amountMinor: 50000,
    currency: 'INR',
    paymentMethod: 'Wallet',
    preferredGateway: 'Gateway C',
    outcome: 'Failure',
  }).transaction
  const rFail = initiateSimulatedRefund({
    transactionId: failedTxn.id,
    refundAmountMinor: 10000,
    refundType: 'Partial',
    reason: 'Invalid refund',
  })
  assert.equal(rFail.success, false)
  assert.ok(getRefunds().some((r) => r.transactionId === successTxn.id))
})

// 4. Routing rule validation & CRUD + evaluation
test('Routing rules validate, create, edit preserving ID, duplicate, and evaluate', () => {
  const invalidMinGtMax = validateRoutingRule({
    name: 'Test Rule',
    priority: 1,
    minAmountInput: '500',
    maxAmountInput: '100',
    conditions: { currency: 'INR' },
    actions: { applyStrategy: 'Smart' },
  })
  assert.match(invalidMinGtMax ?? '', /cannot exceed/)

  const invalidNoCondition = validateRoutingRule({
    name: 'Empty Rule',
    priority: 1,
    minAmountInput: '',
    maxAmountInput: '',
    conditions: { currency: 'ANY', paymentMethod: 'ANY', country: 'ANY', cardNetwork: 'ANY', merchantId: 'ANY' },
    actions: { applyStrategy: 'Smart' },
  })
  assert.match(invalidNoCondition ?? '', /at least one/)

  const created = createRoutingRule({
    name: 'QA Custom Rule',
    description: 'QA test',
    enabled: true,
    priority: 1,
    conditions: { currency: 'EUR', paymentMethod: 'Credit Card', country: 'DE' },
    actions: { applyStrategy: 'Cost-Based' },
  })
  const updated = updateRoutingRule(created.id, {
    name: 'QA Custom Rule Updated',
  })
  assert.equal(updated?.id, created.id)
  assert.equal(updated?.enabled, true)

  const dup = duplicateRoutingRule(created.id)
  assert.ok(dup && dup.id !== created.id)

  const evalRes = evaluateRoutingRules({
    amountMinor: 20000,
    currency: 'EUR',
    country: 'DE',
    paymentMethod: 'Credit Card',
    merchantId: 'MER-102',
    eligibleGateways: INITIAL_MANAGED_GATEWAYS,
  })
  assert.equal(evalRes.winningRule?.id, created.id)

  assert.equal(deleteRoutingRule(created.id), true)
  assert.ok(!getRoutingRules().some((r) => r.id === created.id))
})

// 5. Intelligent routing strategies & failover simulation
test('Intelligent routing supports all 6 strategies and failover', () => {
  const strategies = [
    'Smart',
    'Weighted',
    'Priority',
    'Cost-Based',
    'Latency-Based',
    'Failover',
  ] as const

  for (const strategy of strategies) {
    const decision = simulateIntelligentRouting({
      amountMinor: 250000,
      currency: 'INR',
      country: 'IN',
      paymentMethod: 'UPI',
      merchantId: 'MER-101',
      merchantName: 'Apex Retail India',
      strategy,
    })
    assert.equal(decision.finalStatus, 'Payment Successful')
    assert.ok(decision.finalGatewayName)
  }

  const failoverDecision = simulateIntelligentRouting({
    amountMinor: 250000,
    currency: 'INR',
    country: 'IN',
    paymentMethod: 'UPI',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    strategy: 'Priority',
    simulatePrimaryFailure: true,
  })
  assert.equal(failoverDecision.retryCount, 1)
  assert.ok(failoverDecision.failoverHistory.length >= 1)
})

// 6. Gateway validation, weights, and pagination
test('Gateway validation rejects duplicates and pagination slices cleanly', () => {
  const existing = getGateways()[0]
  const dupError = validateGatewayInput({
    name: existing.name,
    provider: 'Razorpay',
    status: 'Active',
    enabled: true,
    priority: 9,
    weightPercent: 10,
    feePercent: 1.5,
    flatFeeMinor: 100,
    minAmountMinor: 100,
    maxAmountMinor: 50000,
    timeoutThresholdMs: 3000,
    healthThresholdPercent: 95,
    supportedCurrencies: ['INR'],
    supportedMethods: ['UPI'],
    merchantCode: 'UNIQUE_CODE_999',
    apiKeyLabel: 'sim_key',
  })
  assert.match(dupError ?? '', /already exists/)

  const created = createGateway({
    name: 'QA Gateway',
    provider: 'Stripe',
    status: 'Active',
    enabled: false,
    priority: 10,
    weightPercent: 0,
    feePercent: 2.0,
    flatFeeMinor: 100,
    minAmountMinor: 100,
    maxAmountMinor: 100000,
    timeoutThresholdMs: 3000,
    healthThresholdPercent: 95,
    supportedCurrencies: ['USD'],
    supportedMethods: ['Credit Card'],
    merchantCode: 'SIM_QA_GW',
    apiKeyLabel: 'sim_qa_xxxx',
  })
  assert.ok(getGateways().some((g) => g.id === created.id))
  assert.equal(deleteGateway(created.id), true)
  assert.equal(validateEnabledWeights().total, 100)

  const page2 = paginateRecords([1, 2, 3, 4, 5, 6, 7], 2, 5)
  assert.deepEqual(page2.items, [6, 7])
  assert.equal(page2.totalPages, 2)
})

// 7. Analytics filtering & no double-counting
test('Analytics filtering filters by method and avoids double-counting gateways', () => {
  const txns = getTransactions()
  const upiOnly = filterTransactionsForAnalytics(txns, {
    dateWindow: '90d',
    paymentMethod: 'UPI',
  })
  assert.ok(upiOnly.every((t) => t.paymentMethod === 'UPI'))

  const gwMetrics = filterGatewayMetrics(INITIAL_MANAGED_GATEWAYS, txns, {
    dateWindow: '90d',
    selectedProvider: 'ALL',
    paymentMethod: 'ALL',
  })
  const sumCounts = gwMetrics.rows.reduce((s, r) => s + r.transactions, 0)
  assert.equal(sumCounts, gwMetrics.filteredTransactions.length)
})

// 8. LocalStorage corruption recovery & settings persistence
test('Storage helpers recover from invalid JSON and settings persist', () => {
  window.localStorage.setItem('broken_arr', '{bad json')
  assert.deepEqual(safeReadArray('broken_arr', [{ id: 1 }]), [{ id: 1 }])

  window.localStorage.setItem('broken_obj', 'null')
  assert.deepEqual(safeReadObject('broken_obj', { a: 10 }), { a: 10 })

  const custom = getAppSettings()
  custom.paymentDisplay.transactionPageSize = 15
  saveAppSettings(custom)
  assert.equal(getAppSettings().paymentDisplay.transactionPageSize, 15)

  const reset = resetAppSettings()
  assert.equal(reset.paymentDisplay.transactionPageSize, 8)
})

// 9. Transaction status update lifecycle
test('updateTransactionStatus appends lifecycle event without mutating older events', () => {
  const txn = createSimulatedPayment({
    referenceId: 'REF-LIFE-UPD',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    amountMinor: 50000,
    currency: 'INR',
    paymentMethod: 'UPI',
    preferredGateway: 'Gateway A',
    outcome: 'Pending',
  }).transaction
  const prevLen = txn.lifecycleTimeline.length
  const updated = updateTransactionStatus(
    txn.id,
    'Payment Successful',
    'Confirmed asynchronously'
  )
  assert.equal(updated?.status, 'Payment Successful')
  assert.equal(updated?.lifecycleTimeline.length, prevLen + 1)
})

// 10. Login placeholder service check
await test('submitLoginPlaceholder avoids fake auth and targets future Spring Boot endpoint', async () => {
  const res = await submitLoginPlaceholder({
    email: 'user@payroute.io',
    password: 'samplePassword1',
  })
  assert.equal(res.connected, false)
  assert.match(res.endpoint, /\/api\/v1\/auth\/login$/)
})

// 11. Phase 6: Merchant onboarding, verification, status transitions & audit logs
await test('Merchant onboarding, verification approval/rejection, status transitions, and audit logs work', () => {
  const onboarded = submitMerchantOnboarding({
    merchantName: 'Phase6 Store',
    registeredBusinessName: 'Phase6 Store Pvt Ltd',
    businessType: 'Private Limited',
    industry: 'Retail',
    businessCategory: 'Retail',
    registrationNumber: 'SIM-P6-101',
    website: 'https://phase6.sim',
    description: 'Simulated merchant',
    contactPerson: 'Test User',
    email: 'p6store@merchant.sim',
    contactPhone: '+91-98000-22222',
    country: 'IN',
    state: 'KA',
    city: 'Bengaluru',
    address: '10 MG Road',
    businessRegFile: 'reg_sim.pdf',
    taxIdFile: 'tax_sim.pdf',
    addressProofFile: 'addr_sim.pdf',
    supportedCurrencies: ['INR'],
    supportedMethods: ['UPI'],
    minAmountMajor: '1',
    maxAmountMajor: '10000',
    assignedGatewayId: 'gw-razorpay',
    processingFeePercent: '1.5',
  })
  assert.equal(onboarded.success, true)
  const mId = onboarded.merchant!.merchantId
  assert.equal(onboarded.merchant!.status, 'Pending')

  const badReject = reviewMerchantApplication({
    merchantId: mId,
    decision: 'Reject',
    comments: '',
  })
  assert.equal(badReject.success, false)

  const approved = reviewMerchantApplication({
    merchantId: mId,
    decision: 'Approve',
    comments: 'Looks good',
  })
  assert.equal(approved.success, true)
  assert.equal(getMerchantById(mId)?.status, 'Active')

  const suspended = transitionMerchantStatus(mId, 'Suspended')
  assert.equal(suspended.success, true)
  assert.equal(getMerchantById(mId)?.status, 'Suspended')

  const logs = getMerchantAuditLogs(mId)
  assert.ok(logs.some((l) => l.eventType === 'MERCHANT_CREATED'))
  assert.ok(logs.some((l) => l.eventType === 'VERIFICATION_ACTION'))
  assert.ok(logs.some((l) => l.eventType === 'STATUS_CHANGED'))
})

// 12. Phase 6: Merchant configuration & Phase 5 routing integration
await test('Merchant payment/routing config validates and governs Phase 5 routing engine', () => {
  const defaults = createDefaultMerchantConfig('MER-101')
  const invalidPay = saveMerchantPaymentConfig('MER-101', {
    ...defaults.payment,
    minTransactionMinor: 50000,
    maxTransactionMinor: 1000,
  })
  assert.equal(invalidPay.success, false)

  const validPay = saveMerchantPaymentConfig('MER-101', {
    ...defaults.payment,
    enabledMethods: {
      UPI: true,
      'Credit Card': false,
      'Debit Card': true,
      'Net Banking': false,
      Wallet: false,
    },
  })
  assert.equal(validPay.success, true)

  const invalidWeightRouting = saveMerchantRoutingConfig('MER-101', {
    ...defaults.routing,
    defaultStrategy: 'Weighted',
    assignedGatewayIds: ['gw-razorpay', 'gw-stripe'],
    weightedDistribution: { 'gw-razorpay': 50, 'gw-stripe': 20 },
  })
  assert.equal(invalidWeightRouting.success, false)

  const blockedRouting = simulateIntelligentRouting({
    amountMinor: 10000,
    currency: 'INR',
    country: 'IN',
    paymentMethod: 'Credit Card',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    strategy: 'Smart',
  })
  assert.equal(blockedRouting.finalStatus, 'Payment Failed')
})

// 13. Phase 6: Merchant groups, analytics CSV, and tenant isolation
await test('Merchant groups, analytics CSV export, and tenant isolation filter work', () => {
  const grpRes = createMerchantGroup({
    name: 'VIP Fintech',
    description: 'High volume',
    defaultStrategy: 'Smart',
    defaultFeePercent: 1.5,
  })
  assert.equal(grpRes.success, true)
  assignMerchantToGroup('MER-101', grpRes.group!.id)
  assert.ok(
    getMerchantGroups().some(
      (g) => g.id === grpRes.group!.id && g.merchantIds.includes('MER-101')
    )
  )

  const analytics = getMerchantAnalytics({
    merchantId: 'MER-101',
    dateWindow: '90d',
  })
  const csv = buildMerchantAnalyticsCsv(analytics.filteredTransactions)
  assert.match(csv, /^Transaction ID,/)

  const scoped = filterRecordsByTenant(analytics.filteredTransactions, 'MER-101')
  assert.ok(scoped.every((t) => t.merchantId === 'MER-101'))
})

// 14. Phase 7: Deterministic strategies, duplicate protection, circuit breakers & routing history
await test('Phase 7 strategies, duplicate protection, circuit breakers, and routing history work', () => {
  const phase7Strategies = [
    'Best Performance',
    'Lowest Cost',
    'Highest Success Rate',
    'Priority Based',
    'Weighted Distribution',
    'Rule Based',
  ] as const

  for (const s of phase7Strategies) {
    const res = simulateIntelligentRouting({
      amountMinor: 120000,
      currency: 'INR',
      country: 'IN',
      paymentMethod: 'UPI',
      merchantId: 'MER-101',
      merchantName: 'Apex Retail India',
      strategy: s,
      referenceId: `REF-P7-${s.replace(/\s+/g, '-')}`,
    })
    assert.equal(res.finalStatus, 'Payment Successful')
  }

  // Duplicate transaction protection
  const dupRes = simulateIntelligentRouting({
    amountMinor: 120000,
    currency: 'INR',
    country: 'IN',
    paymentMethod: 'UPI',
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    strategy: 'Best Performance',
    referenceId: 'REF-P7-Best-Performance',
  })
  assert.equal(dupRes.finalStatus, 'Payment Failed')
  assert.match(dupRes.explanation, /Duplicate transaction protection/)

  // Suspended merchant blocked
  const suspendedRes = simulateIntelligentRouting({
    amountMinor: 50000,
    currency: 'INR',
    country: 'IN',
    paymentMethod: 'UPI',
    merchantId: 'MER-107',
    merchantName: 'VoltPay Digital',
    strategy: 'Best Performance',
    referenceId: 'REF-P7-SUSPENDED',
  })
  assert.equal(suspendedRes.finalStatus, 'Payment Failed')

  // Circuit breaker state transitions & recovery
  assert.equal(transitionCircuitBreaker('gw-razorpay', 'Open'), 'Open')
  assert.equal(getGatewayById('gw-razorpay')?.circuitBreaker, 'Open')
  assert.equal(transitionCircuitBreaker('gw-razorpay', 'Half-Open'), 'Half-Open')
  assert.equal(probeHalfOpenGateway('gw-razorpay', false), 'Open')
  assert.equal(transitionCircuitBreaker('gw-razorpay', 'Half-Open'), 'Half-Open')
  assert.equal(probeHalfOpenGateway('gw-razorpay', true), 'Closed')

  // Engine settings weight validation
  const badWeights = saveRoutingEngineSettings({
    defaultStrategy: 'Best Performance',
    performanceWeights: { successRate: 50, latency: 50, cost: 10, availability: 10 },
    enableDuplicateProtection: true,
    enableRuleEvaluation: true,
    updatedAt: new Date().toISOString(),
  })
  assert.equal(badWeights.success, false)

  // Routing history persisted & tenant-isolated
  const allHistory = getRoutingHistory('ALL')
  assert.ok(allHistory.some((h) => h.referenceId === 'REF-P7-Lowest-Cost'))
  const mer101History = getRoutingHistory('MER-101')
  assert.ok(mer101History.every((h) => h.merchantId === 'MER-101'))
})

console.log(`\nSummary: ${passed} passed, ${failed} failed`)
if (failed > 0) {
  process.exit(1)
}
