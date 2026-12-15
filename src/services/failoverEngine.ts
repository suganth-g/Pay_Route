import type {
  CircuitBreakerState,
  FailoverConfig,
  FailoverEvent,
} from '../types'
import {
  INITIAL_FAILOVER_CONFIG,
  INITIAL_FAILOVER_EVENTS,
} from '../data/phase5MockData'
import { getGatewayById, updateGateway } from './gatewayService'

const FAILOVER_CONFIG_KEY = 'payroute_failover_config_v1'
const FAILOVER_EVENTS_KEY = 'payroute_failover_events_v1'

export function getFailoverConfig(): FailoverConfig {
  try {
    const raw = window.localStorage.getItem(FAILOVER_CONFIG_KEY)
    if (!raw) {
      window.localStorage.setItem(
        FAILOVER_CONFIG_KEY,
        JSON.stringify(INITIAL_FAILOVER_CONFIG)
      )
      return { ...INITIAL_FAILOVER_CONFIG }
    }
    return JSON.parse(raw) as FailoverConfig
  } catch {
    return { ...INITIAL_FAILOVER_CONFIG }
  }
}

export function saveFailoverConfig(config: FailoverConfig): void {
  try {
    window.localStorage.setItem(FAILOVER_CONFIG_KEY, JSON.stringify(config))
  } catch {
    // Ignore storage quota errors
  }
}

export function getFailoverEvents(): FailoverEvent[] {
  try {
    const raw = window.localStorage.getItem(FAILOVER_EVENTS_KEY)
    if (!raw) {
      window.localStorage.setItem(
        FAILOVER_EVENTS_KEY,
        JSON.stringify(INITIAL_FAILOVER_EVENTS)
      )
      return [...INITIAL_FAILOVER_EVENTS]
    }
    const parsed = JSON.parse(raw) as FailoverEvent[]
    return Array.isArray(parsed) ? parsed : [...INITIAL_FAILOVER_EVENTS]
  } catch {
    return [...INITIAL_FAILOVER_EVENTS]
  }
}

export function recordFailoverEvent(
  event: Omit<FailoverEvent, 'id' | 'timestamp'>
): FailoverEvent {
  const newEvent: FailoverEvent = {
    ...event,
    id: `fo-${Date.now().toString(36)}`,
    timestamp: new Date().toISOString(),
  }
  const existing = getFailoverEvents()
  try {
    window.localStorage.setItem(
      FAILOVER_EVENTS_KEY,
      JSON.stringify([newEvent, ...existing].slice(0, 50))
    )
  } catch {
    // Ignore storage errors
  }
  return newEvent
}

export function computeRetryDelayMs(
  baseDelayMs: number,
  attempt: number,
  exponentialBackoff: boolean
): number {
  if (!exponentialBackoff) return baseDelayMs
  return Math.min(baseDelayMs * Math.pow(2, attempt - 1), 5000)
}

export function recordGatewayFailureForCircuitBreaker(
  gatewayId: string,
  threshold: number
): CircuitBreakerState {
  const gw = getGatewayById(gatewayId)
  if (!gw) return 'Closed'
  const nextFailures = gw.consecutiveFailures + 1
  const nextCircuit: CircuitBreakerState =
    nextFailures >= threshold ? 'Open' : gw.circuitBreaker
  updateGateway(gatewayId, {
    consecutiveFailures: nextFailures,
    circuitBreaker: nextCircuit,
    status: nextCircuit === 'Open' ? 'Failed' : 'Degraded',
  })
  return nextCircuit
}

export function simulateGatewayRecovery(gatewayId: string): CircuitBreakerState {
  const gw = getGatewayById(gatewayId)
  if (!gw) return 'Closed'
  updateGateway(gatewayId, {
    consecutiveFailures: 0,
    circuitBreaker: 'Closed',
    status: gw.enabled ? 'Active' : 'Inactive',
    healthScore: Math.max(gw.healthScore, 94),
  })
  return 'Closed'
}
