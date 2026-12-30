function getBrowserStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null
    }
    return window.localStorage
  } catch {
    return null
  }
}

export function safeReadArray<T>(key: string, fallback: T[]): T[] {
  const storage = getBrowserStorage()
  if (!storage) return [...fallback]

  try {
    const raw = storage.getItem(key)
    if (!raw) {
      storage.setItem(key, JSON.stringify(fallback))
      return [...fallback]
    }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return [...fallback]
    }
    const validObjects = parsed.filter(
      (item): item is T => typeof item === 'object' && item !== null
    )
    return validObjects.length === 0 && parsed.length > 0
      ? [...fallback]
      : validObjects
  } catch {
    return [...fallback]
  }
}

export function safeReadObject<T extends object>(key: string, fallback: T): T {
  const storage = getBrowserStorage()
  if (!storage) return { ...fallback }

  try {
    const raw = storage.getItem(key)
    if (!raw) {
      storage.setItem(key, JSON.stringify(fallback))
      return { ...fallback }
    }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ...fallback }
    }
    return { ...fallback, ...(parsed as Partial<T>) }
  } catch {
    return { ...fallback }
  }
}

export function safeWriteJson(key: string, value: unknown): void {
  const storage = getBrowserStorage()
  if (!storage) return
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export const PAYROUTE_STORAGE_KEYS = [
  'payroute_simulated_transactions_v1',
  'payroute_simulated_refunds_v1',
  'payroute_managed_gateways_v1',
  'payroute_routing_rules_v1',
  'payroute_failover_config_v1',
  'payroute_failover_events_v1',
  'payroute_health_events_v1',
  'payroute_managed_merchants_v1',
  'payroute_merchant_configs_v1',
  'payroute_merchant_groups_v1',
  'payroute_merchant_audit_v1',
  'payroute_merchant_notifications_v1',
  'payroute_routing_history_v1',
  'payroute_routing_engine_settings_v1',
  'payroute_app_settings_v1',
  'payroute_read_notifications_v1',
  'payroute_simulated_tenant_v1',
  'payroute_risk_thresholds_v1',
  'payroute_risk_rules_v1',
  'payroute_risk_lists_v1',
  'payroute_risk_assessments_v1',
  'payroute_fraud_alerts_v1',
  'payroute_recon_records_v1',
  'payroute_recon_discrepancies_v1',
  'payroute_settlements_v1',
  'payroute_settlement_batches_v1',
  'payroute_merchant_settlement_configs_v1',
  'payroute_recon_audit_v1',
  'payroute_financial_notifications_v1',
  'payroute_dev_settings_v1',
  'payroute_dev_api_keys_v1',
  'payroute_dev_webhooks_v1',
  'payroute_dev_webhook_events_v1',
  'payroute_dev_webhook_deliveries_v1',
  'payroute_dev_api_logs_v1',
  'payroute_dev_rate_limits_v1',
  'payroute_dev_audit_logs_v1',
] as const

export function clearAllPayRouteData(): void {
  const storage = getBrowserStorage()
  if (!storage) return
  try {
    for (const key of PAYROUTE_STORAGE_KEYS) {
      storage.removeItem(key)
    }
  } catch {
    // Ignore storage access errors
  }
}
