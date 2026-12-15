import type {
  CurrencyCode,
  ManagedGateway,
  RoutingRule,
  RuleEvaluationTrace,
  SimulationPaymentMethod,
} from '../types'
import { INITIAL_ROUTING_RULES } from '../data/phase5MockData'

const RULES_STORAGE_KEY = 'payroute_routing_rules_v1'

function readRules(): RoutingRule[] {
  try {
    const raw = window.localStorage.getItem(RULES_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(
        RULES_STORAGE_KEY,
        JSON.stringify(INITIAL_ROUTING_RULES)
      )
      return [...INITIAL_ROUTING_RULES]
    }
    const parsed = JSON.parse(raw) as RoutingRule[]
    return Array.isArray(parsed) ? parsed : [...INITIAL_ROUTING_RULES]
  } catch {
    return [...INITIAL_ROUTING_RULES]
  }
}

export function saveRoutingRules(rules: RoutingRule[]): void {
  try {
    window.localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules))
  } catch {
    // Ignore storage quota errors
  }
}

export function getRoutingRules(): RoutingRule[] {
  return readRules().sort((a, b) => a.priority - b.priority)
}

export function createRoutingRule(
  input: Omit<RoutingRule, 'id' | 'createdAt' | 'updatedAt'>
): RoutingRule {
  const all = readRules()
  const now = new Date().toISOString()
  const rule: RoutingRule = {
    ...input,
    id: `rule-${Date.now().toString(36)}`,
    createdAt: now,
    updatedAt: now,
  }
  saveRoutingRules([...all, rule])
  return rule
}

export function updateRoutingRule(
  id: string,
  updates: Partial<RoutingRule>
): RoutingRule | null {
  const all = readRules()
  const idx = all.findIndex((r) => r.id === id)
  if (idx === -1) return null
  const updated: RoutingRule = {
    ...all[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  }
  const next = [...all]
  next[idx] = updated
  saveRoutingRules(next)
  return updated
}

export function deleteRoutingRule(id: string): boolean {
  const all = readRules()
  const next = all.filter((r) => r.id !== id)
  if (next.length === all.length) return false
  saveRoutingRules(next)
  return true
}

export function duplicateRoutingRule(id: string): RoutingRule | null {
  const all = readRules()
  const source = all.find((r) => r.id === id)
  if (!source) return null
  return createRoutingRule({
    ...source,
    name: `${source.name} (Copy)`,
    priority: all.length + 1,
    enabled: false,
  })
}

export interface RuleEvaluationContext {
  amountMinor: number
  currency: CurrencyCode
  country: string
  paymentMethod: SimulationPaymentMethod
  merchantId: string
  eligibleGateways: ManagedGateway[]
}

export function evaluateRoutingRules(context: RuleEvaluationContext): {
  traces: RuleEvaluationTrace[]
  winningRule: RoutingRule | null
} {
  const rules = getRoutingRules().filter((r) => r.enabled)
  const traces: RuleEvaluationTrace[] = []
  let winningRule: RoutingRule | null = null

  for (const rule of rules) {
    const c = rule.conditions
    const failures: string[] = []

    if (c.minAmountMinor !== undefined && context.amountMinor < c.minAmountMinor) {
      failures.push(`amount < ${c.minAmountMinor / 100}`)
    }
    if (c.maxAmountMinor !== undefined && context.amountMinor > c.maxAmountMinor) {
      failures.push(`amount > ${c.maxAmountMinor / 100}`)
    }
    if (c.currency && c.currency !== 'ANY' && c.currency !== context.currency) {
      failures.push(`currency != ${c.currency}`)
    }
    if (
      c.paymentMethod &&
      c.paymentMethod !== 'ANY' &&
      c.paymentMethod !== context.paymentMethod
    ) {
      failures.push(`method != ${c.paymentMethod}`)
    }
    if (c.merchantId && c.merchantId !== 'ANY' && c.merchantId !== context.merchantId) {
      failures.push(`merchant != ${c.merchantId}`)
    }
    if (c.country && c.country !== 'ANY' && c.country !== context.country) {
      failures.push(`country != ${c.country}`)
    }
    if (
      c.minSuccessRate !== undefined &&
      !context.eligibleGateways.some((g) => g.successRate >= c.minSuccessRate!)
    ) {
      failures.push(`no gateway >= ${c.minSuccessRate}% success`)
    }

    const matched = failures.length === 0
    traces.push({
      ruleId: rule.id,
      ruleName: rule.name,
      priority: rule.priority,
      matched,
      reason: matched
        ? 'All rule conditions satisfied.'
        : `Rejected: ${failures.join(', ')}`,
    })

    if (matched && !winningRule) {
      winningRule = rule
    }
  }

  return { traces, winningRule }
}
