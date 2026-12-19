import type {
  CurrencyCode,
  MerchantCombinedConfig,
  MerchantPaymentConfig,
  MerchantRoutingConfig,
  SimulationPaymentMethod,
} from '../types'
import { safeReadObject, safeWriteJson } from '../utils/storageHelpers'
import { getGateways } from './gatewayService'
import {
  addMerchantNotification,
  appendMerchantAuditLog,
} from './merchantAuditService'
import { getMerchantById } from './merchantService'

const MERCHANT_CONFIGS_KEY = 'payroute_merchant_configs_v1'

export function createDefaultMerchantConfig(
  merchantId: string
): MerchantCombinedConfig {
  const gateways = getGateways()
  const primaryGw = gateways[0]?.id ?? 'gw-razorpay'
  const backupGw = gateways[1]?.id ?? primaryGw
  const priorities: Record<string, number> = {}
  const weights: Record<string, number> = {}
  gateways.forEach((g, idx) => {
    priorities[g.id] = idx + 1
    weights[g.id] = g.weightPercent
  })
  const now = new Date().toISOString()

  return {
    payment: {
      merchantId,
      enabledMethods: {
        UPI: true,
        'Credit Card': true,
        'Debit Card': true,
        'Net Banking': true,
        Wallet: true,
      },
      supportedCurrencies: ['INR', 'USD', 'EUR', 'GBP'],
      minTransactionMinor: 100,
      maxTransactionMinor: 50000000,
      dailyLimitMinor: 250000000,
      monthlyLimitMinor: 2500000000,
      refundLimitMinor: 50000000,
      processingFeePercent: 1.85,
      settlementCycle: 'T+1',
      updatedAt: now,
    },
    routing: {
      merchantId,
      defaultStrategy: 'Smart',
      assignedGatewayIds: gateways.filter((g) => g.enabled).map((g) => g.id),
      gatewayPriorities: priorities,
      weightedDistribution: weights,
      backupGatewayId: backupGw,
      autoFailoverEnabled: true,
      maxRetries: 2,
      supportedMethods: ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Wallet'],
      currencyRoutingMap: {},
      updatedAt: now,
    },
  }
}

function readAllConfigs(): Record<string, MerchantCombinedConfig> {
  return safeReadObject<Record<string, MerchantCombinedConfig>>(
    MERCHANT_CONFIGS_KEY,
    {}
  )
}

export function getMerchantConfiguration(
  merchantId: string
): MerchantCombinedConfig {
  const map = readAllConfigs()
  return map[merchantId] ?? createDefaultMerchantConfig(merchantId)
}

export function validateMerchantPaymentConfig(
  cfg: MerchantPaymentConfig
): string | null {
  const anyMethodEnabled = Object.values(cfg.enabledMethods).some(Boolean)
  if (!anyMethodEnabled) {
    return 'At least one payment method must be enabled.'
  }
  if (cfg.supportedCurrencies.length === 0) {
    return 'Select at least one supported currency.'
  }
  if (cfg.minTransactionMinor < 0 || cfg.maxTransactionMinor <= 0) {
    return 'Transaction limits must be positive.'
  }
  if (cfg.minTransactionMinor > cfg.maxTransactionMinor) {
    return 'Minimum transaction amount cannot exceed maximum amount.'
  }
  if (cfg.dailyLimitMinor < cfg.maxTransactionMinor) {
    return 'Daily limit must be greater than or equal to single-transaction max limit.'
  }
  if (cfg.monthlyLimitMinor < cfg.dailyLimitMinor) {
    return 'Monthly limit must be greater than or equal to daily limit.'
  }
  if (cfg.refundLimitMinor <= 0) {
    return 'Refund limit must be greater than zero.'
  }
  if (cfg.processingFeePercent < 0 || cfg.processingFeePercent > 25) {
    return 'Processing fee must be between 0% and 25%.'
  }
  return null
}

export function validateMerchantRoutingConfig(
  cfg: MerchantRoutingConfig
): string | null {
  if (cfg.assignedGatewayIds.length === 0) {
    return 'Assign at least one gateway to the merchant.'
  }
  if (cfg.defaultStrategy === 'Weighted') {
    const sum = cfg.assignedGatewayIds.reduce(
      (s, id) => s + (cfg.weightedDistribution[id] ?? 0),
      0
    )
    if (sum !== 100) {
      return `Assigned gateway weights must total 100% for Weighted routing (currently ${sum}%).`
    }
  }
  if (cfg.maxRetries < 0 || cfg.maxRetries > 5) {
    return 'Max retries must be between 0 and 5.'
  }
  return null
}

export function saveMerchantPaymentConfig(
  merchantId: string,
  payment: MerchantPaymentConfig
): { success: boolean; error?: string } {
  const err = validateMerchantPaymentConfig(payment)
  if (err) return { success: false, error: err }

  const all = readAllConfigs()
  const existing = all[merchantId] ?? createDefaultMerchantConfig(merchantId)
  const enabledMethodsList = (
    Object.keys(payment.enabledMethods) as SimulationPaymentMethod[]
  ).filter((m) => payment.enabledMethods[m])

  const next: MerchantCombinedConfig = {
    payment: { ...payment, updatedAt: new Date().toISOString() },
    routing: {
      ...existing.routing,
      supportedMethods: enabledMethodsList,
    },
  }
  all[merchantId] = next
  safeWriteJson(MERCHANT_CONFIGS_KEY, all)

  const merchant = getMerchantById(merchantId)
  appendMerchantAuditLog({
    merchantId,
    merchantName: merchant?.merchantName ?? merchantId,
    eventType: 'PAYMENT_CONFIG_UPDATED',
    description: `Updated payment methods (${enabledMethodsList.join(', ')}), currencies (${payment.supportedCurrencies.join(', ')}), and fee (${payment.processingFeePercent}%).`,
    newValue: `${payment.processingFeePercent}% · ${payment.settlementCycle}`,
  })
  addMerchantNotification({
    merchantId,
    merchantName: merchant?.merchantName ?? merchantId,
    eventType: 'CONFIG_UPDATED',
    title: `Payment Config Updated: ${merchant?.merchantName ?? merchantId}`,
    description: `Fee ${payment.processingFeePercent}% · Settlement ${payment.settlementCycle}`,
    path: `/merchants/${merchantId}`,
  })

  return { success: true }
}

export function saveMerchantRoutingConfig(
  merchantId: string,
  routing: MerchantRoutingConfig
): { success: boolean; error?: string } {
  const err = validateMerchantRoutingConfig(routing)
  if (err) return { success: false, error: err }

  const all = readAllConfigs()
  const existing = all[merchantId] ?? createDefaultMerchantConfig(merchantId)
  all[merchantId] = {
    ...existing,
    routing: { ...routing, updatedAt: new Date().toISOString() },
  }
  safeWriteJson(MERCHANT_CONFIGS_KEY, all)

  const merchant = getMerchantById(merchantId)
  appendMerchantAuditLog({
    merchantId,
    merchantName: merchant?.merchantName ?? merchantId,
    eventType: 'ROUTING_UPDATED',
    description: `Saved merchant routing (${routing.defaultStrategy}) across ${routing.assignedGatewayIds.length} gateway(s).`,
    previousValue: existing.routing.defaultStrategy,
    newValue: routing.defaultStrategy,
  })
  addMerchantNotification({
    merchantId,
    merchantName: merchant?.merchantName ?? merchantId,
    eventType: 'CONFIG_UPDATED',
    title: `Routing Config Updated: ${merchant?.merchantName ?? merchantId}`,
    description: `Strategy: ${routing.defaultStrategy} · Failover: ${
      routing.autoFailoverEnabled ? 'On' : 'Off'
    }`,
    path: `/merchants/${merchantId}`,
  })

  return { success: true }
}

export function getEnabledMethodsForMerchant(
  merchantId: string
): SimulationPaymentMethod[] {
  const cfg = getMerchantConfiguration(merchantId)
  return (
    Object.keys(cfg.payment.enabledMethods) as SimulationPaymentMethod[]
  ).filter((m) => cfg.payment.enabledMethods[m])
}

export function getSupportedCurrenciesForMerchant(
  merchantId: string
): CurrencyCode[] {
  return getMerchantConfiguration(merchantId).payment.supportedCurrencies
}
