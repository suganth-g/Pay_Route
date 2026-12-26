import type {
  RiskDecision,
  RiskEntityType,
  RiskListEntry,
  RiskListType,
  RiskRule,
  RiskRuleCategory,
  RiskRuleCondition,
  RiskThresholds,
} from '../types/riskFraud'
import {
  INITIAL_RISK_LIST_ENTRIES,
  INITIAL_RISK_RULES,
  INITIAL_RISK_THRESHOLDS,
} from '../data/riskFraudMockData'
import {
  safeReadArray,
  safeReadObject,
  safeWriteJson,
} from '../utils/storageHelpers'

export const RISK_THRESHOLDS_KEY = 'payroute_risk_thresholds_v1'
export const RISK_RULES_KEY = 'payroute_risk_rules_v1'
export const RISK_LISTS_KEY = 'payroute_risk_lists_v1'

export function getRiskThresholds(): RiskThresholds {
  return safeReadObject<RiskThresholds>(RISK_THRESHOLDS_KEY, INITIAL_RISK_THRESHOLDS)
}

export function validateRiskThresholds(thresholds: RiskThresholds): string | null {
  if (
    thresholds.challengeScore < 1 ||
    thresholds.reviewScore < 1 ||
    thresholds.blockScore < 1 ||
    thresholds.blockScore > 100
  ) {
    return 'Risk score thresholds must be between 1 and 100.'
  }
  if (
    !(
      thresholds.challengeScore < thresholds.reviewScore &&
      thresholds.reviewScore < thresholds.blockScore
    )
  ) {
    return 'Thresholds must follow: Challenge < Review < Block.'
  }
  if (thresholds.velocityWindowMinutes < 1 || thresholds.velocityWindowMinutes > 1440) {
    return 'Velocity window must be between 1 and 1440 minutes.'
  }
  if (thresholds.maxTxnsPerHour < 1) {
    return 'Max transactions per hour must be at least 1.'
  }
  if (thresholds.maxAmountPerHourMinor <= 0 || thresholds.highAmountThresholdMinor <= 0) {
    return 'Amount thresholds must be greater than zero.'
  }
  return null
}

export function saveRiskThresholds(
  thresholds: RiskThresholds
): { success: boolean; error?: string; data?: RiskThresholds } {
  const err = validateRiskThresholds(thresholds)
  if (err) return { success: false, error: err }
  const saved: RiskThresholds = {
    ...thresholds,
    updatedAt: new Date().toISOString(),
  }
  safeWriteJson(RISK_THRESHOLDS_KEY, saved)
  return { success: true, data: saved }
}

export function resetRiskThresholds(): RiskThresholds {
  const reset = {
    ...INITIAL_RISK_THRESHOLDS,
    updatedAt: new Date().toISOString(),
  }
  safeWriteJson(RISK_THRESHOLDS_KEY, reset)
  return reset
}

export function getRiskRules(): RiskRule[] {
  return safeReadArray<RiskRule>(RISK_RULES_KEY, INITIAL_RISK_RULES).sort(
    (a, b) => a.priority - b.priority
  )
}

export function saveRiskRules(rules: RiskRule[]): void {
  safeWriteJson(RISK_RULES_KEY, rules)
}

export interface RiskRuleInput {
  name: string
  description: string
  category: RiskRuleCategory
  enabled: boolean
  priority: number
  scoreImpact: number
  action: RiskDecision
  conditions: RiskRuleCondition[]
}

export function validateRiskRuleInput(input: RiskRuleInput): string | null {
  if (!input.name.trim()) return 'Rule name is required.'
  if (input.priority < 1 || !Number.isFinite(input.priority)) {
    return 'Priority must be a positive number.'
  }
  if (input.scoreImpact < 1 || input.scoreImpact > 100) {
    return 'Score impact must be between 1 and 100.'
  }
  if (input.conditions.length === 0) {
    return 'Add at least one condition.'
  }
  for (const cond of input.conditions) {
    if (!cond.value.trim()) {
      return `Condition value is required for field "${cond.field}".`
    }
  }
  return null
}

export function createRiskRule(
  input: RiskRuleInput
): { success: boolean; error?: string; rule?: RiskRule } {
  const err = validateRiskRuleInput(input)
  if (err) return { success: false, error: err }

  const existing = getRiskRules()
  const nowIso = new Date().toISOString()
  const rule: RiskRule = {
    id: `rr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category,
    enabled: input.enabled,
    priority: Math.round(input.priority),
    scoreImpact: Math.round(input.scoreImpact),
    action: input.action,
    conditions: input.conditions.map((c) => ({ ...c, value: c.value.trim() })),
    hitCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  }
  saveRiskRules([...existing, rule])
  return { success: true, rule }
}

export function updateRiskRule(
  ruleId: string,
  patch: Partial<RiskRuleInput>
): RiskRule | null {
  const existing = getRiskRules()
  const idx = existing.findIndex((r) => r.id === ruleId)
  if (idx === -1) return null

  const updated: RiskRule = {
    ...existing[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  saveRiskRules(next)
  return updated
}

export function toggleRiskRule(ruleId: string): RiskRule | null {
  const existing = getRiskRules()
  const target = existing.find((r) => r.id === ruleId)
  if (!target) return null
  return updateRiskRule(ruleId, { enabled: !target.enabled })
}

export function deleteRiskRule(ruleId: string): boolean {
  const existing = getRiskRules()
  const next = existing.filter((r) => r.id !== ruleId)
  if (next.length === existing.length) return false
  saveRiskRules(next)
  return true
}

export function incrementRuleHitCounts(ruleIds: string[]): void {
  if (ruleIds.length === 0) return
  const idSet = new Set(ruleIds)
  const existing = getRiskRules()
  const next = existing.map((rule) =>
    idSet.has(rule.id) ? { ...rule, hitCount: rule.hitCount + 1 } : rule
  )
  saveRiskRules(next)
}

export function getRiskListEntries(listType?: RiskListType): RiskListEntry[] {
  const all = safeReadArray<RiskListEntry>(
    RISK_LISTS_KEY,
    INITIAL_RISK_LIST_ENTRIES
  )
  if (!listType) return all
  return all.filter((e) => e.listType === listType)
}

export function saveRiskListEntries(entries: RiskListEntry[]): void {
  safeWriteJson(RISK_LISTS_KEY, entries)
}

export interface RiskListEntryInput {
  listType: RiskListType
  entityType: RiskEntityType
  value: string
  reason: string
  createdBy?: string
}

export function addRiskListEntry(
  input: RiskListEntryInput
): { success: boolean; error?: string; entry?: RiskListEntry } {
  const cleanValue = input.value.trim()
  if (!cleanValue) return { success: false, error: 'Entity value is required.' }
  if (!input.reason.trim()) return { success: false, error: 'Reason is required.' }

  const existing = getRiskListEntries()
  const duplicate = existing.some(
    (e) =>
      e.listType === input.listType &&
      e.entityType === input.entityType &&
      e.value.toLowerCase() === cleanValue.toLowerCase()
  )
  if (duplicate) {
    return {
      success: false,
      error: `This ${input.entityType.toLowerCase()} is already in the ${input.listType.toLowerCase()}.`,
    }
  }

  const entry: RiskListEntry = {
    id: `rl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    listType: input.listType,
    entityType: input.entityType,
    value: cleanValue,
    reason: input.reason.trim(),
    active: true,
    createdAt: new Date().toISOString(),
    createdBy: input.createdBy?.trim() || 'Risk Ops Analyst',
  }
  saveRiskListEntries([entry, ...existing])
  return { success: true, entry }
}

export function toggleRiskListEntry(entryId: string): RiskListEntry | null {
  const existing = getRiskListEntries()
  const idx = existing.findIndex((e) => e.id === entryId)
  if (idx === -1) return null
  const updated: RiskListEntry = { ...existing[idx], active: !existing[idx].active }
  const next = [...existing]
  next[idx] = updated
  saveRiskListEntries(next)
  return updated
}

export function deleteRiskListEntry(entryId: string): boolean {
  const existing = getRiskListEntries()
  const next = existing.filter((e) => e.id !== entryId)
  if (next.length === existing.length) return false
  saveRiskListEntries(next)
  return true
}
