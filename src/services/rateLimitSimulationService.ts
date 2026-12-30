import type { RateLimitConfiguration } from '../types/developer'
import { INITIAL_RATE_LIMITS } from '../data/developerMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'
import { appendDeveloperAuditLog } from './developerAuditService'

export const DEV_RATE_LIMITS_KEY = 'payroute_dev_rate_limits_v1'

export function getRateLimits(): RateLimitConfiguration[] {
  return safeReadArray<RateLimitConfiguration>(
    DEV_RATE_LIMITS_KEY,
    INITIAL_RATE_LIMITS
  )
}

export function saveRateLimits(list: RateLimitConfiguration[]): void {
  safeWriteJson(DEV_RATE_LIMITS_KEY, list)
}

export function updateRateLimit(
  id: string,
  patch: Pick<RateLimitConfiguration, 'limit' | 'windowMinutes'>
): { success: boolean; error?: string; data?: RateLimitConfiguration } {
  if (patch.limit < 1 || !Number.isFinite(patch.limit)) {
    return { success: false, error: 'Request limit must be at least 1.' }
  }
  if (patch.windowMinutes < 1 || patch.windowMinutes > 1440) {
    return { success: false, error: 'Time window must be between 1 and 1440 minutes.' }
  }
  const all = getRateLimits()
  const idx = all.findIndex((r) => r.id === id)
  if (idx === -1) return { success: false, error: 'Rate limit rule not found.' }

  const updated: RateLimitConfiguration = {
    ...all[idx],
    limit: Math.round(patch.limit),
    windowMinutes: Math.round(patch.windowMinutes),
    updatedAt: new Date().toISOString(),
  }
  const next = [...all]
  next[idx] = updated
  saveRateLimits(next)
  appendDeveloperAuditLog({
    action: 'RATE_LIMIT_UPDATED',
    resource: id,
    description: `Updated "${updated.name}" to ${updated.limit} req / ${updated.windowMinutes} min.`,
  })
  return { success: true, data: updated }
}

export function resetRateLimitUsage(id: string): RateLimitConfiguration | null {
  const all = getRateLimits()
  const idx = all.findIndex((r) => r.id === id)
  if (idx === -1) return null
  const current = all[idx]
  const updated: RateLimitConfiguration = {
    ...current,
    currentUsage: 0,
    resetAt: new Date(Date.now() + current.windowMinutes * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  }
  const next = [...all]
  next[idx] = updated
  saveRateLimits(next)
  appendDeveloperAuditLog({
    action: 'RATE_LIMIT_RESET',
    resource: id,
    description: `Reset simulated usage counter for "${updated.name}".`,
  })
  return updated
}

/**
 * Checks and increments simulated usage counters.
 * Returns `allowed: false` with the breached rule when quota is exceeded (HTTP 429 simulation).
 */
export function checkAndConsumeRateLimit(params: {
  merchantId?: string
  apiKeyId?: string
}): { allowed: boolean; breachedRule?: RateLimitConfiguration; remaining: number } {
  const all = getRateLimits()
  const matching = all.filter(
    (r) =>
      r.scope === 'global' ||
      (r.scope === 'merchant' && r.targetId === params.merchantId) ||
      (r.scope === 'api_key' && r.targetId === params.apiKeyId)
  )

  for (const rule of matching) {
    if (rule.currentUsage >= rule.limit) {
      return { allowed: false, breachedRule: rule, remaining: 0 }
    }
  }

  let minRemaining = Number.POSITIVE_INFINITY
  const next = all.map((r) => {
    if (matching.some((m) => m.id === r.id)) {
      const nextUsage = r.currentUsage + 1
      minRemaining = Math.min(minRemaining, Math.max(0, r.limit - nextUsage))
      return { ...r, currentUsage: nextUsage, updatedAt: new Date().toISOString() }
    }
    return r
  })
  saveRateLimits(next)

  return {
    allowed: true,
    remaining: Number.isFinite(minRemaining) ? minRemaining : 100,
  }
}

export function resetRateLimitsDemoData(): void {
  safeWriteJson(DEV_RATE_LIMITS_KEY, [...INITIAL_RATE_LIMITS])
}
