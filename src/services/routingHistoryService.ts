import type { RoutingEngineSettings, RoutingHistoryEntry } from '../types'
import { safeReadArray, safeReadObject, safeWriteJson } from '../utils/storageHelpers'
import { filterRecordsByTenant } from '../utils/tenantContext'

const ROUTING_HISTORY_KEY = 'payroute_routing_history_v1'
const ROUTING_ENGINE_SETTINGS_KEY = 'payroute_routing_engine_settings_v1'

export const DEFAULT_ROUTING_ENGINE_SETTINGS: RoutingEngineSettings = {
  defaultStrategy: 'Best Performance',
  performanceWeights: {
    successRate: 45,
    latency: 25,
    cost: 15,
    availability: 15,
  },
  enableDuplicateProtection: true,
  enableRuleEvaluation: true,
  updatedAt: '2026-12-19T00:00:00.000Z',
}

const INITIAL_ROUTING_HISTORY: RoutingHistoryEntry[] = []

export function getRoutingEngineSettings(): RoutingEngineSettings {
  const obj = safeReadObject<RoutingEngineSettings>(
    ROUTING_ENGINE_SETTINGS_KEY,
    DEFAULT_ROUTING_ENGINE_SETTINGS
  )
  return {
    ...DEFAULT_ROUTING_ENGINE_SETTINGS,
    ...obj,
    performanceWeights: {
      ...DEFAULT_ROUTING_ENGINE_SETTINGS.performanceWeights,
      ...obj.performanceWeights,
    },
  }
}

export function saveRoutingEngineSettings(
  settings: RoutingEngineSettings
): { success: boolean; error?: string } {
  const w = settings.performanceWeights
  const total = w.successRate + w.latency + w.cost + w.availability
  if (total !== 100) {
    return {
      success: false,
      error: `Performance scoring weights must total 100% (currently ${total}%).`,
    }
  }
  safeWriteJson(ROUTING_ENGINE_SETTINGS_KEY, {
    ...settings,
    updatedAt: new Date().toISOString(),
  })
  return { success: true }
}

export function getRoutingHistory(tenantId?: 'ALL' | string): RoutingHistoryEntry[] {
  const list = safeReadArray<RoutingHistoryEntry>(
    ROUTING_HISTORY_KEY,
    INITIAL_ROUTING_HISTORY
  )
  const sorted = [...list].sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  return filterRecordsByTenant(sorted, tenantId)
}

export function appendRoutingHistory(
  entry: RoutingHistoryEntry
): RoutingHistoryEntry {
  const existing = safeReadArray<RoutingHistoryEntry>(
    ROUTING_HISTORY_KEY,
    INITIAL_ROUTING_HISTORY
  )
  safeWriteJson(ROUTING_HISTORY_KEY, [entry, ...existing].slice(0, 100))
  return entry
}

export function clearRoutingHistory(): void {
  safeWriteJson(ROUTING_HISTORY_KEY, [])
}
