import type { FinancialReportType } from '../types/reconciliation'
import { getReconciliationRecords } from './reconciliationService'
import { getDiscrepancies } from './discrepancyService'
import {
  getGatewaySettlementAnalytics,
  getSettlements,
} from './settlementService'
import {
  appendReconAuditLog,
  SIMULATED_OPERATORS,
} from './reconciliationAuditService'

export interface GeneratedReport {
  type: FinancialReportType
  title: string
  generatedAt: string
  columns: string[]
  rows: (string | number)[][]
}

export interface ReportFilterOptions {
  dateFrom?: string
  dateTo?: string
  merchantId?: string | 'ALL'
  gateway?: string | 'ALL'
}

export const REPORT_CATALOG: { type: FinancialReportType; label: string; description: string }[] = [
  { type: 'daily_reconciliation', label: 'Daily Reconciliation Report', description: 'Transaction vs settlement match status by day.' },
  { type: 'weekly_reconciliation', label: 'Weekly Reconciliation Report', description: 'Weekly roll-up of matched, mismatched, and unmatched records.' },
  { type: 'monthly_reconciliation', label: 'Monthly Reconciliation Report', description: 'Monthly financial reconciliation accuracy summary.' },
  { type: 'merchant_settlement', label: 'Merchant Settlement Report', description: 'Merchant-wise gross, deductions, and net settlement totals.' },
  { type: 'gateway_settlement', label: 'Gateway Settlement Report', description: 'Gateway fees, refunds, delays, and settlement outcomes.' },
  { type: 'discrepancy', label: 'Discrepancy Report', description: 'Open, investigating, escalated, and resolved discrepancies.' },
  { type: 'fee_summary', label: 'Fee Summary Report', description: 'Gateway and platform fee breakdown across settlements.' },
  { type: 'refund_adjustment', label: 'Refund Adjustment Report', description: 'Settlements adjusted for full or partial refunds.' },
]

function inDateRange(date: string, from?: string, to?: string): boolean {
  if (from && date < from) return false
  if (to && date > to) return false
  return true
}

export function generateFinancialReport(
  type: FinancialReportType,
  filters: ReportFilterOptions = {},
  logAudit = false
): GeneratedReport {
  const generatedAt = new Date().toISOString()
  const label = REPORT_CATALOG.find((r) => r.type === type)?.label ?? type

  const reconFiltered = getReconciliationRecords().filter((r) => {
    if (!inDateRange(r.transactionDate, filters.dateFrom, filters.dateTo)) return false
    if (filters.merchantId && filters.merchantId !== 'ALL' && r.merchantId !== filters.merchantId) {
      return false
    }
    if (filters.gateway && filters.gateway !== 'ALL' && r.gateway !== filters.gateway) {
      return false
    }
    return true
  })

  const settlementsFiltered = getSettlements().filter((s) => {
    if (!inDateRange(s.scheduledDate, filters.dateFrom, filters.dateTo)) return false
    if (filters.merchantId && filters.merchantId !== 'ALL' && s.merchantId !== filters.merchantId) {
      return false
    }
    if (filters.gateway && filters.gateway !== 'ALL' && s.gateway !== filters.gateway) {
      return false
    }
    return true
  })

  let columns: string[] = []
  let rows: (string | number)[][] = []

  switch (type) {
    case 'daily_reconciliation':
    case 'weekly_reconciliation':
    case 'monthly_reconciliation': {
      columns = [
        'Reconciliation ID',
        'Transaction ID',
        'Merchant',
        'Gateway',
        'Tx Amount',
        'Settled Amount',
        'Difference',
        'Currency',
        'Tx Date',
        'Status',
      ]
      rows = reconFiltered.map((r) => [
        r.id,
        r.transactionId,
        r.merchantName,
        r.gateway,
        (r.transactionAmountMinor / 100).toFixed(2),
        (r.settlementAmountMinor / 100).toFixed(2),
        (r.differenceMinor / 100).toFixed(2),
        r.currency,
        r.transactionDate,
        r.status,
      ])
      break
    }
    case 'merchant_settlement': {
      columns = [
        'Merchant ID',
        'Merchant',
        'Settlements',
        'Gross Amount',
        'Refunds',
        'Fees',
        'Net Settlement',
      ]
      const byMerchant = new Map<string, typeof settlementsFiltered>()
      for (const s of settlementsFiltered) {
        const list = byMerchant.get(s.merchantId) ?? []
        list.push(s)
        byMerchant.set(s.merchantId, list)
      }
      rows = Array.from(byMerchant.entries()).map(([mId, items]) => [
        mId,
        items[0].merchantName,
        items.length,
        (items.reduce((a, b) => a + b.grossAmountMinor, 0) / 100).toFixed(2),
        (items.reduce((a, b) => a + b.refundAmountMinor, 0) / 100).toFixed(2),
        (
          items.reduce((a, b) => a + b.gatewayFeeMinor + b.platformFeeMinor, 0) / 100
        ).toFixed(2),
        (items.reduce((a, b) => a + b.netSettlementMinor, 0) / 100).toFixed(2),
      ])
      break
    }
    case 'gateway_settlement': {
      columns = [
        'Gateway',
        'Records',
        'Gross Amount',
        'Net Settlement',
        'Gateway Fees',
        'Platform Fees',
        'Success %',
        'Avg Delay (h)',
      ]
      rows = getGatewaySettlementAnalytics(settlementsFiltered).map((g) => [
        g.gateway,
        g.recordCount,
        (g.grossAmountMinor / 100).toFixed(2),
        (g.netSettlementMinor / 100).toFixed(2),
        (g.gatewayFeesMinor / 100).toFixed(2),
        (g.platformFeesMinor / 100).toFixed(2),
        `${g.successRatePercent}%`,
        g.avgDelayHours,
      ])
      break
    }
    case 'discrepancy': {
      const discs = getDiscrepancies().filter((d) => {
        if (!inDateRange(d.createdAt.slice(0, 10), filters.dateFrom, filters.dateTo)) {
          return false
        }
        if (filters.merchantId && filters.merchantId !== 'ALL' && d.merchantId !== filters.merchantId) {
          return false
        }
        if (filters.gateway && filters.gateway !== 'ALL' && d.gateway !== filters.gateway) {
          return false
        }
        return true
      })
      columns = [
        'Discrepancy ID',
        'Transaction ID',
        'Merchant',
        'Category',
        'Severity',
        'Status',
        'Difference',
        'Currency',
        'Assigned To',
      ]
      rows = discs.map((d) => [
        d.id,
        d.transactionId,
        d.merchantName,
        d.category,
        d.severity,
        d.status,
        (d.differenceMinor / 100).toFixed(2),
        d.currency,
        d.assignedTo ?? 'Unassigned',
      ])
      break
    }
    case 'fee_summary': {
      columns = [
        'Settlement ID',
        'Merchant',
        'Gateway',
        'Gross Amount',
        'Gateway Fee',
        'Platform Fee',
        'Other Deductions',
        'Currency',
      ]
      rows = settlementsFiltered.map((s) => [
        s.id,
        s.merchantName,
        s.gateway,
        (s.grossAmountMinor / 100).toFixed(2),
        (s.gatewayFeeMinor / 100).toFixed(2),
        (s.platformFeeMinor / 100).toFixed(2),
        (s.otherDeductionMinor / 100).toFixed(2),
        s.currency,
      ])
      break
    }
    case 'refund_adjustment': {
      columns = [
        'Settlement ID',
        'Transaction ID',
        'Merchant',
        'Gross Amount',
        'Refund Deduction',
        'Net Settlement',
        'Currency',
        'Scheduled Date',
      ]
      rows = settlementsFiltered
        .filter((s) => s.refundAmountMinor > 0)
        .map((s) => [
          s.id,
          s.transactionId,
          s.merchantName,
          (s.grossAmountMinor / 100).toFixed(2),
          (s.refundAmountMinor / 100).toFixed(2),
          (s.netSettlementMinor / 100).toFixed(2),
          s.currency,
          s.scheduledDate,
        ])
      break
    }
  }

  if (logAudit) {
    appendReconAuditLog({
      action: 'REPORT_GENERATED',
      module: 'Reports',
      actor: SIMULATED_OPERATORS[0],
      description: `Generated ${label} (${rows.length} rows).`,
      relatedRecordId: type,
    })
  }

  return { type, title: label, generatedAt, columns, rows }
}

export function reportToCsv(report: GeneratedReport): string {
  const esc = (v: string | number) => {
    const s = String(v)
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }
  return [
    report.columns.map(esc).join(','),
    ...report.rows.map((r) => r.map(esc).join(',')),
  ].join('\n')
}
