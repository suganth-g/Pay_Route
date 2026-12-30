import type { WebhookDeliveryAttempt } from '../types/developer'

/**
 * Calculates exponential backoff delay in seconds for a retry attempt.
 * Attempt 1 (initial) = 0s
 * Attempt 2 = baseInterval * 1
 * Attempt 3 = baseInterval * 2
 * Attempt 4 = baseInterval * 4
 */
export function calculateBackoffDelaySec(
  attemptNumber: number,
  baseIntervalSec: number
): number {
  if (attemptNumber <= 1) return 0
  const factor = Math.pow(2, attemptNumber - 2)
  return Math.min(3600, Math.round(baseIntervalSec * factor))
}

export function canRetryDelivery(
  attemptsCount: number,
  maxAttempts: number
): boolean {
  return attemptsCount < maxAttempts
}

export function buildRetryAttempt(params: {
  attemptNumber: number
  baseIntervalSec: number
  outcome: 'Success' | 'Failed' | 'Timeout'
  timeoutMs: number
}): WebhookDeliveryAttempt {
  const backoffDelaySec = calculateBackoffDelaySec(
    params.attemptNumber,
    params.baseIntervalSec
  )
  const timestamp = new Date().toISOString()

  if (params.outcome === 'Success') {
    return {
      attemptNumber: params.attemptNumber,
      status: 'Success',
      httpStatus: 200,
      durationMs: 120 + params.attemptNumber * 18,
      backoffDelaySec,
      responseMessage: `Simulated 200 OK on attempt #${params.attemptNumber}.`,
      timestamp,
    }
  }
  if (params.outcome === 'Timeout') {
    return {
      attemptNumber: params.attemptNumber,
      status: 'Timeout',
      httpStatus: 504,
      durationMs: params.timeoutMs,
      backoffDelaySec,
      responseMessage: `Simulated timeout after ${params.timeoutMs}ms on attempt #${params.attemptNumber}.`,
      timestamp,
    }
  }
  return {
    attemptNumber: params.attemptNumber,
    status: 'Failed',
    httpStatus: params.attemptNumber % 2 === 0 ? 503 : 500,
    durationMs: 240 + params.attemptNumber * 35,
    backoffDelaySec,
    responseMessage: `Simulated HTTP ${params.attemptNumber % 2 === 0 ? 503 : 500} failure on attempt #${params.attemptNumber}.`,
    timestamp,
  }
}
