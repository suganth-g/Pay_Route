import type { RoutingRuleCondition, RoutingRuleAction } from '../types'

export interface RuleValidationInput {
  name: string
  priority: number
  minAmountInput: string
  maxAmountInput: string
  conditions: RoutingRuleCondition
  actions: RoutingRuleAction
}

export function validateRoutingRule(input: RuleValidationInput): string | null {
  if (!input.name.trim()) {
    return 'Rule Name is required.'
  }
  if (!Number.isFinite(input.priority) || input.priority < 1) {
    return 'Rule Priority must be 1 or greater.'
  }

  const minVal =
    input.minAmountInput.trim() === '' ? undefined : Number(input.minAmountInput)
  const maxVal =
    input.maxAmountInput.trim() === '' ? undefined : Number(input.maxAmountInput)

  if (minVal !== undefined && (!Number.isFinite(minVal) || minVal < 0)) {
    return 'Minimum Amount must be non-negative.'
  }
  if (maxVal !== undefined && (!Number.isFinite(maxVal) || maxVal < 0)) {
    return 'Maximum Amount must be non-negative.'
  }
  if (minVal !== undefined && maxVal !== undefined && minVal > maxVal) {
    return 'Minimum Amount cannot exceed Maximum Amount.'
  }

  if (
    input.conditions.merchantId &&
    input.conditions.merchantId !== 'ANY' &&
    !/^[A-Za-z0-9_-]{3,}$/.test(input.conditions.merchantId.trim())
  ) {
    return 'Merchant ID must be at least 3 alphanumeric characters (or "ANY").'
  }

  const hasUsableCondition =
    (input.conditions.currency && input.conditions.currency !== 'ANY') ||
    (input.conditions.paymentMethod && input.conditions.paymentMethod !== 'ANY') ||
    (input.conditions.country && input.conditions.country !== 'ANY') ||
    (input.conditions.cardNetwork && input.conditions.cardNetwork !== 'ANY') ||
    (input.conditions.merchantId && input.conditions.merchantId !== 'ANY') ||
    minVal !== undefined ||
    maxVal !== undefined ||
    Boolean(input.actions.targetGatewayId)

  if (!hasUsableCondition) {
    return 'Specify at least one routing condition (e.g., Currency, Method, Amount, Country, Merchant ID) or Target Gateway.'
  }

  return null
}
