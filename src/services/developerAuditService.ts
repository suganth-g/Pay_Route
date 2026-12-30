import type {
  DeveloperAuditEvent,
  DeveloperSettings,
} from '../types/developer'
import {
  INITIAL_DEVELOPER_AUDIT_LOGS,
  INITIAL_DEVELOPER_SETTINGS,
} from '../data/developerMockData'
import {
  safeReadArray,
  safeReadObject,
  safeWriteJson,
} from '../utils/storageHelpers'

export const DEV_SETTINGS_KEY = 'payroute_dev_settings_v1'
export const DEV_AUDIT_KEY = 'payroute_dev_audit_logs_v1'

export function getDeveloperSettings(): DeveloperSettings {
  return safeReadObject<DeveloperSettings>(
    DEV_SETTINGS_KEY,
    INITIAL_DEVELOPER_SETTINGS
  )
}

export function saveDeveloperSettings(
  settings: DeveloperSettings,
  operator = 'DevOps Sandbox Admin'
): DeveloperSettings {
  const updated: DeveloperSettings = {
    ...settings,
    updatedAt: new Date().toISOString(),
  }
  safeWriteJson(DEV_SETTINGS_KEY, updated)
  appendDeveloperAuditLog({
    operator,
    action: 'SETTINGS_UPDATED',
    resource: 'developer_settings',
    description: `Updated developer defaults (env: ${updated.defaultEnvironment}, version: ${updated.defaultApiVersion}, maxRetries: ${updated.defaultMaxRetries}).`,
  })
  return updated
}

export function getDeveloperAuditLogs(): DeveloperAuditEvent[] {
  return safeReadArray<DeveloperAuditEvent>(
    DEV_AUDIT_KEY,
    INITIAL_DEVELOPER_AUDIT_LOGS
  )
}

export function appendDeveloperAuditLog(input: {
  operator?: string
  action: string
  resource: string
  description: string
}): DeveloperAuditEvent {
  const existing = getDeveloperAuditLogs()
  const entry: DeveloperAuditEvent = {
    id: `daud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    operator: input.operator?.trim() || 'DevOps Sandbox Admin',
    action: input.action,
    resource: input.resource,
    description: input.description,
    timestamp: new Date().toISOString(),
  }
  safeWriteJson(DEV_AUDIT_KEY, [entry, ...existing].slice(0, 300))
  return entry
}

export function resetDeveloperAuditAndSettings(): void {
  safeWriteJson(DEV_SETTINGS_KEY, { ...INITIAL_DEVELOPER_SETTINGS })
  safeWriteJson(DEV_AUDIT_KEY, [...INITIAL_DEVELOPER_AUDIT_LOGS])
}
