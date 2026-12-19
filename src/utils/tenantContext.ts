import { safeReadObject, safeWriteJson } from './storageHelpers'

const TENANT_CONTEXT_KEY = 'payroute_simulated_tenant_v1'

export interface SimulatedTenantContext {
  activeTenantId: 'ALL' | string
  modeLabel: string
}

const DEFAULT_TENANT: SimulatedTenantContext = {
  activeTenantId: 'ALL',
  modeLabel: 'Platform Admin (All Merchants)',
}

export function getSimulatedTenantContext(): SimulatedTenantContext {
  return safeReadObject<SimulatedTenantContext>(TENANT_CONTEXT_KEY, DEFAULT_TENANT)
}

export function setSimulatedTenantContext(
  merchantId: 'ALL' | string,
  merchantName?: string
): SimulatedTenantContext {
  const next: SimulatedTenantContext = {
    activeTenantId: merchantId,
    modeLabel:
      merchantId === 'ALL'
        ? 'Platform Admin (All Merchants)'
        : `Merchant View: ${merchantName ?? merchantId}`,
  }
  safeWriteJson(TENANT_CONTEXT_KEY, next)
  return next
}

/**
 * Filters merchant-scoped records according to the simulated tenant view.
 * NOTE: Frontend simulation only — does not provide server-enforced multi-tenant security.
 */
export function filterRecordsByTenant<T extends { merchantId: string }>(
  records: T[],
  tenantId?: 'ALL' | string
): T[] {
  const activeId = tenantId ?? getSimulatedTenantContext().activeTenantId
  if (!activeId || activeId === 'ALL') return records
  return records.filter((r) => r.merchantId === activeId)
}
