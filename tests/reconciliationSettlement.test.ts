import assert from 'node:assert/strict'
import {
  calculateSettlementBreakdown,
  validateFeeConfig,
} from '../src/services/settlementCalculationEngine'
import { matchTransactionsToSettlements } from '../src/services/reconciliationMatchingEngine'
import {
  DEMO_SETTLEMENT_FEED,
  DEMO_TRANSACTIONS_FOR_RECON,
} from '../src/data/reconciliationMockData'
import {
  getReconciliationRecords,
  recordsToCsv,
  resolveReconciliationRecord,
  runReconciliation,
} from '../src/services/reconciliationService'
import {
  getDiscrepancies,
  updateDiscrepancy,
} from '../src/services/discrepancyService'
import {
  cancelSettlementBatch,
  createSettlementBatch,
  getSettlementBatches,
  processSettlementBatch,
  validateSettlementBatch,
} from '../src/services/settlementBatchService'
import {
  getMerchantSettlementConfigs,
  saveMerchantSettlementConfig,
} from '../src/services/settlementService'
import {
  generateFinancialReport,
  reportToCsv,
} from '../src/services/financialReportService'
import {
  addFinancialNotification,
  getFinancialNotifications,
  getReconAuditLogs,
} from '../src/services/reconciliationAuditService'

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

test('Settlement calculation engine computes exact deterministic net amount', () => {
  const res = calculateSettlementBreakdown({
    grossAmountMinor: 100000,
    refundAmountMinor: 20000,
    currency: 'INR',
    feeConfig: {
      gatewayFeePercent: 2,
      gatewayFeeFixedMinor: 100,
      platformFeePercent: 0.5,
      platformFeeFixedMinor: 50,
      otherDeductionMinor: 25,
      roundingMode: 'nearest',
    },
  })
  // netBeforeFees = 80000; gwFee = 1600+100=1700; platformFee = 400+50=450; other = 25
  assert.equal(res.gatewayFeeMinor, 1700)
  assert.equal(res.platformFeeMinor, 450)
  assert.equal(res.otherDeductionMinor, 25)
  assert.equal(res.netSettlementMinor, 80000 - 1700 - 450 - 25)

  assert.ok(validateFeeConfig({
    gatewayFeePercent: 30,
    gatewayFeeFixedMinor: 0,
    platformFeePercent: 1,
    platformFeeFixedMinor: 0,
    otherDeductionMinor: 0,
    roundingMode: 'nearest',
  }))
})

test('Matching engine detects exact, partial, mismatch, duplicate, missing settlement, missing tx, currency, and date discrepancies', () => {
  const out = matchTransactionsToSettlements(
    DEMO_TRANSACTIONS_FOR_RECON,
    DEMO_SETTLEMENT_FEED
  )
  assert.ok(out.records.some((r) => r.transactionId === 'TXN-8001' && r.status === 'Matched'))
  assert.ok(out.records.some((r) => r.transactionId === 'TXN-8003' && r.issueType === 'AMOUNT_MISMATCH'))
  assert.ok(out.records.some((r) => r.transactionId === 'TXN-8004' && r.status === 'Partially Matched'))
  assert.ok(out.records.some((r) => r.transactionId === 'TXN-8005' && r.status === 'Duplicate'))
  assert.ok(out.records.some((r) => r.transactionId === 'TXN-8006' && r.issueType === 'CURRENCY_MISMATCH'))
  assert.ok(out.records.some((r) => r.transactionId === 'TXN-8007' && r.issueType === 'MISSING_SETTLEMENT'))
  assert.ok(out.records.some((r) => r.transactionId === 'TXN-8009' && r.issueType === 'DATE_DISCREPANCY'))
  assert.ok(out.records.some((r) => r.issueType === 'MISSING_TRANSACTION'))
})

test('Reconciliation run persists records, logs audit entry, and supports manual resolve', () => {
  const preview = runReconciliation({ previewOnly: true })
  assert.equal(preview.summary.previewOnly, true)

  const run = runReconciliation({ previewOnly: false })
  assert.equal(run.summary.previewOnly, false)
  assert.ok(getReconciliationRecords().length >= 9)
  assert.ok(getReconAuditLogs('Reconciliation').some((a) => a.relatedRecordId === run.summary.runId))

  const rec = getReconciliationRecords().find((r) => r.status === 'Mismatch')
  assert.ok(rec)
  const resolved = resolveReconciliationRecord(rec!.id, 'Verified credit note')
  assert.equal(resolved?.status, 'Resolved')
  assert.match(recordsToCsv(getReconciliationRecords()), /^Reconciliation ID,/)
})

test('Discrepancy assignment, evidence, escalation, and resolution append audit history', () => {
  const first = getDiscrepancies()[0]
  const updated = updateDiscrepancy(first.id, {
    assignedTo: 'Priya Nair (Finance Ops)',
    evidenceRef: 'EV-UNIT-TEST.csv',
    note: 'Investigated test note',
    status: 'Resolved',
  })
  assert.equal(updated?.status, 'Resolved')
  assert.ok(updated?.evidenceRefs.includes('EV-UNIT-TEST.csv'))
  assert.ok(updated?.auditHistory.length && updated.auditHistory.length > first.auditHistory.length)
})

test('Settlement batch create, validate, process, retry, and cancel lifecycle works', () => {
  const created = createSettlementBatch({
    name: 'QA Batch',
    groupBy: 'merchant',
    groupValue: 'Apex Retail India',
    scheduledDate: '2026-12-30',
    currency: 'INR',
    transactionIds: ['TXN-8001', 'TXN-8002'],
  })
  assert.equal(created.success, true)
  const id = created.batch!.id

  const validated = validateSettlementBatch(id)
  assert.equal(validated?.status, 'Ready')

  const failedRun = processSettlementBatch(id, { simulateFailure: true })
  assert.equal(failedRun?.status, 'Partially Completed')

  const retried = processSettlementBatch(id, { simulateFailure: false })
  assert.equal(retried?.status, 'Completed')

  const cancelCompleted = cancelSettlementBatch(id)
  assert.equal(cancelCompleted.success, false)

  const draft = createSettlementBatch({
    name: 'Cancelable Batch',
    groupBy: 'date',
    groupValue: '2026-12-31',
    scheduledDate: '2026-12-31',
    currency: 'INR',
    transactionIds: ['TXN-8001'],
  })
  const cancelled = cancelSettlementBatch(draft.batch!.id)
  assert.equal(cancelled.success, true)
  assert.ok(getSettlementBatches().some((b) => b.id === draft.batch!.id && b.status === 'Cancelled'))
})

test('Merchant settlement config validates inputs and persists updates', () => {
  const cfg = getMerchantSettlementConfigs()[0]
  const bad = saveMerchantSettlementConfig({ ...cfg, currencies: [] })
  assert.equal(bad.success, false)

  const ok = saveMerchantSettlementConfig({
    ...cfg,
    schedule: 'Custom',
    customCycleDays: 5,
    onHold: true,
    holdReason: 'QA hold test',
  })
  assert.equal(ok.success, true)
  const reloaded = getMerchantSettlementConfigs().find((c) => c.merchantId === cfg.merchantId)
  assert.equal(reloaded?.customCycleDays, 5)
  assert.equal(reloaded?.onHold, true)
})

test('Financial reports filter correctly and notifications deduplicate', () => {
  const report = generateFinancialReport('merchant_settlement', { merchantId: 'MER-101' }, true)
  assert.equal(report.rows.length, 1)
  assert.match(reportToCsv(report), /^Merchant ID,/)

  const n1 = addFinancialNotification({
    dedupeKey: 'unique-key-1',
    eventType: 'RECON_COMPLETED',
    severity: 'success',
    title: 'Test',
    description: 'First',
    path: '/reconciliation',
  })
  const n2 = addFinancialNotification({
    dedupeKey: 'unique-key-1',
    eventType: 'RECON_COMPLETED',
    severity: 'success',
    title: 'Test Dup',
    description: 'Second',
    path: '/reconciliation',
  })
  assert.ok(n1)
  assert.equal(n2, null)
  assert.equal(getFinancialNotifications().filter((n) => n.dedupeKey === 'unique-key-1').length, 1)
})

console.log(`\nReconciliation & Settlement Test Summary: ${passed} passed, ${failed} failed`)
if (failed > 0) {
  process.exit(1)
}
