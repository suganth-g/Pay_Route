import assert from 'node:assert/strict'
import {
  addRiskListEntry,
  createRiskRule,
  deleteRiskListEntry,
  deleteRiskRule,
  getRiskListEntries,
  getRiskRules,
  getRiskThresholds,
  resetRiskThresholds,
  saveRiskThresholds,
  toggleRiskListEntry,
  toggleRiskRule,
} from '../src/services/riskRulesService'
import {
  evaluateRisk,
  getFraudAlerts,
  getRiskAssessments,
  getRiskSummaryStats,
  scoreToDecision,
  scoreToRiskLevel,
  updateFraudAlertStatus,
} from '../src/services/riskEngineService'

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

function test(name: string, fn: () => void) {
  try {
    setupMockWindow()
    fn()
    passed += 1
    console.log(`PASS: ${name}`)
  } catch (err) {
    failed += 1
    console.error(`FAIL: ${name}`)
    console.error(err)
  }
}

test('Score level and decision mapping obey configured thresholds', () => {
  assert.equal(scoreToRiskLevel(10), 'LOW')
  assert.equal(scoreToRiskLevel(40), 'MEDIUM')
  assert.equal(scoreToRiskLevel(65), 'HIGH')
  assert.equal(scoreToRiskLevel(85), 'CRITICAL')

  const defaults = getRiskThresholds()
  assert.equal(scoreToDecision(15, defaults), 'ALLOW')
  assert.equal(scoreToDecision(40, defaults), 'CHALLENGE')
  assert.equal(scoreToDecision(65, defaults), 'REVIEW')
  assert.equal(scoreToDecision(85, defaults), 'BLOCK')
})

test('Threshold validation enforces Challenge < Review < Block', () => {
  const current = getRiskThresholds()
  const bad = saveRiskThresholds({
    ...current,
    challengeScore: 70,
    reviewScore: 50,
    blockScore: 90,
  })
  assert.equal(bad.success, false)
  assert.match(bad.error ?? '', /Challenge < Review < Block/)

  const ok = saveRiskThresholds({
    ...current,
    challengeScore: 30,
    reviewScore: 55,
    blockScore: 85,
  })
  assert.equal(ok.success, true)
  assert.equal(getRiskThresholds().reviewScore, 55)

  const reset = resetRiskThresholds()
  assert.equal(reset.reviewScore, 60)
})

test('Risk rule CRUD, validation, toggle, and evaluation work', () => {
  const badRule = createRiskRule({
    name: '',
    description: 'Missing name',
    category: 'Amount',
    enabled: true,
    priority: 1,
    scoreImpact: 20,
    action: 'REVIEW',
    conditions: [{ field: 'amountMinor', operator: 'gte', value: '50000' }],
  })
  assert.equal(badRule.success, false)

  const created = createRiskRule({
    name: 'Test Country Block',
    description: 'Block transactions from XX',
    category: 'Geography',
    enabled: true,
    priority: 1,
    scoreImpact: 55,
    action: 'BLOCK',
    conditions: [{ field: 'country', operator: 'eq', value: 'XX' }],
  })
  assert.equal(created.success, true)
  const ruleId = created.rule!.id
  assert.ok(getRiskRules().some((r) => r.id === ruleId))

  const evalBlocked = evaluateRisk({
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    amountMinor: 10000,
    currency: 'USD',
    paymentMethod: 'Credit Card',
    country: 'XX',
    velocityCount1h: 1,
  })
  assert.equal(evalBlocked.decision, 'BLOCK')
  assert.ok(evalBlocked.triggeredRules.some((r) => r.ruleId === ruleId))

  const toggled = toggleRiskRule(ruleId)
  assert.equal(toggled?.enabled, false)

  assert.equal(deleteRiskRule(ruleId), true)
  assert.ok(!getRiskRules().some((r) => r.id === ruleId))
})

test('Blocklist and allowlist overrides take precedence over rule scoring', () => {
  const blocked = evaluateRisk({
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    amountMinor: 1000,
    currency: 'INR',
    paymentMethod: 'UPI',
    customerEmail: 'chargeback.ring@example.net',
  })
  assert.equal(blocked.riskScore, 100)
  assert.equal(blocked.riskLevel, 'CRITICAL')
  assert.equal(blocked.decision, 'BLOCK')
  assert.ok(blocked.blocklistMatch)

  const allowed = evaluateRisk({
    merchantId: 'MER-103',
    merchantName: 'Allowlisted Partner',
    amountMinor: 9900000,
    currency: 'USD',
    paymentMethod: 'Credit Card',
    isNewDevice: true,
    geoMismatch: true,
    velocityCount1h: 20,
  })
  assert.equal(allowed.riskScore, 0)
  assert.equal(allowed.riskLevel, 'LOW')
  assert.equal(allowed.decision, 'ALLOW')
  assert.ok(allowed.allowlistMatch)
})

test('Risk list CRUD prevents duplicates and toggles active status', () => {
  const added = addRiskListEntry({
    listType: 'BLOCKLIST',
    entityType: 'IP',
    value: '203.0.113.55',
    reason: 'Botnet probe',
  })
  assert.equal(added.success, true)

  const dup = addRiskListEntry({
    listType: 'BLOCKLIST',
    entityType: 'IP',
    value: '203.0.113.55',
    reason: 'Duplicate test',
  })
  assert.equal(dup.success, false)

  const toggled = toggleRiskListEntry(added.entry!.id)
  assert.equal(toggled?.active, false)

  assert.equal(deleteRiskListEntry(added.entry!.id), true)
  assert.ok(!getRiskListEntries().some((e) => e.id === added.entry!.id))
})

test('High-risk evaluation auto-creates fraud alert and supports analyst lifecycle', () => {
  const ref = 'REF-RISK-ALERT-TEST'
  const res = evaluateRisk({
    referenceId: ref,
    merchantId: 'MER-101',
    merchantName: 'Apex Retail India',
    amountMinor: 2500000,
    currency: 'INR',
    paymentMethod: 'Credit Card',
    country: 'IN',
    isNewDevice: true,
    geoMismatch: true,
    velocityCount1h: 6,
  })
  assert.ok(res.decision === 'REVIEW' || res.decision === 'BLOCK')
  assert.ok(getRiskAssessments().some((a) => a.referenceId === ref))

  const alert = getFraudAlerts('OPEN').find((a) => a.referenceId === ref)
  assert.ok(alert)

  const inv = updateFraudAlertStatus(alert!.id, 'INVESTIGATING', 'Checking IP logs')
  assert.equal(inv?.status, 'INVESTIGATING')
  assert.equal(inv?.resolutionNote, 'Checking IP logs')

  const confirmed = updateFraudAlertStatus(
    alert!.id,
    'CONFIRMED_FRAUD',
    'Verified stolen card'
  )
  assert.equal(confirmed?.status, 'CONFIRMED_FRAUD')
  assert.ok(confirmed?.resolvedAt)
})

test('Risk summary stats aggregate assessments and alerts accurately', () => {
  const stats = getRiskSummaryStats()
  assert.equal(
    stats.allowCount + stats.challengeCount + stats.reviewCount + stats.blockedCount,
    stats.totalAssessments
  )
  const bucketSum = stats.scoreDistribution.reduce((s, b) => s + b.count, 0)
  assert.equal(bucketSum, stats.totalAssessments)
})

console.log(`\nRisk & Fraud Test Summary: ${passed} passed, ${failed} failed`)
if (failed > 0) {
  process.exit(1)
}
