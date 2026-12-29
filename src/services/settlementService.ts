import type {
  MerchantSettlementConfig,
  SettlementRecord,
  SettlementStatus,
} from '../types/settlement'
import {
  INITIAL_MERCHANT_SETTLEMENT_CONFIGS,
  INITIAL_SETTLEMENT_RECORDS,
} from '../data/reconciliationMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { validateFeeConfig } from './settlementCalculationEngine'
import {
  addFinancialNotification,
  appendReconAuditLog,
  SIMULATED_OPERATORS,
} from './reconciliationAuditService'

export const SETTLEMENTS_STORAGE_KEY = 'payroute_settlements_v1'
export const MERCHANT_SETTLEMENT_CONFIG_KEY =
  'payroute_merchant_settlement_configs_v1'

export function getSettlements(): SettlementRecord[] {
  return safeReadArray<SettlementRecord>(
    SETTLEMENTS_STORAGE_KEY,
    INITIAL_SETTLEMENT_RECORDS
  )
}

export function saveSettlements(list: SettlementRecord[]): void {
  safeWriteJson(SETTLEMENTS_STORAGE_KEY, list)
}

export function updateSettlementStatus(
  id: string,
  nextStatus: SettlementStatus,
  detail?: string,
  actor = SIMULATED_OPERATORS[2]
): SettlementRecord | null {
  const existing = getSettlements()
  const idx = existing.findIndex((s) => s.id === id)
  if (idx === -1) return null

  const current = existing[idx]
  const nowIso = new Date().toISOString()
  const lifecycleStage: SettlementRecord['lifecycleStage'] =
    nextStatus === 'Completed'
      ? 'Settlement Completed'
      : nextStatus === 'Processing' || nextStatus === 'Delayed'
        ? 'Settlement Processing'
        : nextStatus === 'Scheduled' || nextStatus === 'On Hold'
          ? 'Settlement Scheduled'
          : current.lifecycleStage

  const updated: SettlementRecord = {
    ...current,
    status: nextStatus,
    lifecycleStage,
    settledDate: nextStatus === 'Completed' ? nowIso.slice(0, 10) : current.settledDate,
    updatedAt: nowIso,
    timeline: [
      ...current.timeline,
      {
        stage: nextStatus,
        timestamp: nowIso,
        detail: detail || `Status updated to ${nextStatus} by ${actor}.`,
      },
    ],
  }

  const next = [...existing]
  next[idx] = updated
  saveSettlements(next)

  appendReconAuditLog({
    action: 'SETTLEMENT_STATUS_CHANGED',
    module: 'Settlements',
    actor,
    description: `${id} status changed from ${current.status} to ${nextStatus}.`,
    relatedRecordId: id,
  })

  if (nextStatus === 'Completed') {
    addFinancialNotification({
      dedupeKey: `stl-done-${id}`,
      eventType: 'SETTLEMENT_COMPLETED',
      severity: 'success',
      title: `Simulated Settlement Completed: ${id}`,
      description: `${current.merchantName} · ${current.gateway}`,
      path: '/settlements',
    })
  } else if (nextStatus === 'Delayed') {
    addFinancialNotification({
      dedupeKey: `stl-delayed-${id}`,
      eventType: 'SETTLEMENT_DELAYED',
      severity: 'warning',
      title: `Settlement Delayed: ${id}`,
      description: `${current.merchantName} settlement delayed on ${current.gateway}.`,
      path: '/settlements',
    })
  }

  return updated
}

export function getSettlementDashboardSummary(list = getSettlements()) {
  const totalVolumeMinor = list.reduce((s, r) => s + r.netSettlementMinor, 0)
  const pendingCount = list.filter((r) => r.status === 'Pending' || r.status === 'Scheduled').length
  const completedCount = list.filter((r) => r.status === 'Completed').length
  const failedCount = list.filter((r) => r.status === 'Failed').length
  const delayedCount = list.filter((r) => r.status === 'Delayed' || r.status === 'On Hold').length
  const avgDelayHours =
    list.length > 0
      ? Number(
          (
            list.reduce((s, r) => s + r.settlementDelayHours, 0) / list.length
          ).toFixed(1)
        )
      : 0

  return {
    totalVolumeMinor,
    pendingCount,
    completedCount,
    failedCount,
    delayedCount,
    avgDelayHours,
  }
}

export function getMerchantSettlementConfigs(): MerchantSettlementConfig[] {
  return safeReadArray<MerchantSettlementConfig>(
    MERCHANT_SETTLEMENT_CONFIG_KEY,
    INITIAL_MERCHANT_SETTLEMENT_CONFIGS
  )
}

export function saveMerchantSettlementConfig(
  config: MerchantSettlementConfig,
  actor = SIMULATED_OPERATORS[0]
): { success: boolean; error?: string; data?: MerchantSettlementConfig } {
  if (config.schedule === 'Custom' && (config.customCycleDays < 1 || config.customCycleDays > 90)) {
    return {
      success: false,
      error: 'Custom settlement cycle must be between 1 and 90 days.',
    }
  }
  if (config.minThresholdMinor < 0) {
    return {
      success: false,
      error: 'Minimum settlement threshold cannot be negative.',
    }
  }
  if (config.settlementDelayDays < 0 || config.settlementDelayDays > 30) {
    return {
      success: false,
      error: 'Settlement delay must be between 0 and 30 days.',
    }
  }
  if (config.currencies.length === 0) {
    return {
      success: false,
      error: 'Select at least one settlement currency.',
    }
  }
  const feeError = validateFeeConfig(config.feeConfig)
  if (feeError) return { success: false, error: feeError }

  const existing = getMerchantSettlementConfigs()
  const updated: MerchantSettlementConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  }
  const idx = existing.findIndex((c) => c.merchantId === config.merchantId)
  const next =
    idx === -1
      ? [updated, ...existing]
      : existing.map((c, i) => (i === idx ? updated : c))
  safeWriteJson(MERCHANT_SETTLEMENT_CONFIG_KEY, next)

  appendReconAuditLog({
    action: 'SETTLEMENT_CONFIG_UPDATED',
    module: 'Configuration',
    actor,
    description: `Updated settlement config for ${config.merchantName} (${config.schedule}, Hold: ${config.onHold ? 'Yes' : 'No'}).`,
    relatedRecordId: config.merchantId,
  })
  return { success: true, data: updated }
}

export interface GatewaySettlementMetric {
  gateway: string
  recordCount: number
  grossAmountMinor: number
  netSettlementMinor: number
  gatewayFeesMinor: number
  platformFeesMinor: number
  refundDeductionsMinor: number
  outstandingAmountMinor: number
  successRatePercent: number
  failureRatePercent: number
  avgDelayHours: number
}

export function getGatewaySettlementAnalytics(
  list = getSettlements()
): GatewaySettlementMetric[] {
  const map = new Map<string, SettlementRecord[]>()
  for (const r of list) {
    const bucket = map.get(r.gateway) ?? []
    bucket.push(r)
    map.set(r.gateway, bucket)
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([gateway, rows]) => {
      const recordCount = rows.length
      const completed = rows.filter((r) => r.status === 'Completed').length
      const failed = rows.filter((r) => r.status === 'Failed').length
      const outstandingAmountMinor = rows
        .filter((r) => r.status !== 'Completed' && r.status !== 'Cancelled')
        .reduce((s, r) => s + r.netSettlementMinor, 0)

      return {
        gateway,
        recordCount,
        grossAmountMinor: rows.reduce((s, r) => s + r.grossAmountMinor, 0),
        netSettlementMinor: rows.reduce((s, r) => s + r.netSettlementMinor, 0),
        gatewayFeesMinor: rows.reduce((s, r) => s + r.gatewayFeeMinor, 0),
        platformFeesMinor: rows.reduce((s, r) => s + r.platformFeeMinor, 0),
        refundDeductionsMinor: rows.reduce((s, r) => s + r.refundAmountMinor, 0),
        outstandingAmountMinor,
        successRatePercent:
          recordCount > 0 ? Number(((completed / recordCount) * 100).toFixed(1)) : 0,
        failureRatePercent:
          recordCount > 0 ? Number(((failed / recordCount) * 100).toFixed(1)) : 0,
        avgDelayHours:
          recordCount > 0
            ? Number(
                (
                  rows.reduce((s, r) => s + r.settlementDelayHours, 0) / recordCount
                ).toFixed(1)
              )
            : 0,
      }
    })
}

export function resetSettlementDemoData(): void {
  safeWriteJson(SETTLEMENTS_STORAGE_KEY, [...INITIAL_SETTLEMENT_RECORDS])
  safeWriteJson(
    MERCHANT_SETTLEMENT_CONFIG_KEY,
    [...INITIAL_MERCHANT_SETTLEMENT_CONFIGS]
  )
}
