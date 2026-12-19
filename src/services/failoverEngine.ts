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
import {
  safeReadArray,
  safeReadObject,
  safeWriteJson,
} from '../utils/storageHelpers'

const FAILOVER_CONFIG_KEY = 'payroute_failover_config_v1'
const FAILOVER_EVENTS_KEY = 'payroute_failover_events_v1'

export function getFailoverConfig(): FailoverConfig {
  return safeReadObject<FailoverConfig>(
    FAILOVER_CONFIG_KEY,
    INITIAL_FAILOVER_CONFIG
  )
}

export function saveFailoverConfig(config: FailoverConfig): void {
  safeWriteJson(FAILOVER_CONFIG_KEY, config)
}

export function getFailoverEvents(): FailoverEvent[] {
  return safeReadArray<FailoverEvent>(
    FAILOVER_EVENTS_KEY,
    INITIAL_FAILOVER_EVENTS
  )
}

export function recordFailoverEvent(
  event: Omit<FailoverEvent, 'id' | 'timestamp'>
): FailoverEvent {
  const newEvent: FailoverEvent = {
    ...event,
    id: `fo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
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

export function transitionCircuitBreaker(
  gatewayId: string,
  nextState: CircuitBreakerState
): CircuitBreakerState {
  const gw = getGatewayById(gatewayId)
  if (!gw) return 'Closed'

  if (nextState === 'Closed') {
    return simulateGatewayRecovery(gatewayId)
  }

  if (nextState === 'Half-Open') {
    updateGateway(gatewayId, {
      circuitBreaker: 'Half-Open',
      status: 'Degraded',
    })
    return 'Half-Open'
  }

  updateGateway(gatewayId, {
    circuitBreaker: 'Open',
    status: 'Failed',
  })
  return 'Open'
}

export function probeHalfOpenGateway(
  gatewayId: string,
  probeSucceeded: boolean
): CircuitBreakerState {
  if (probeSucceeded) {
    return simulateGatewayRecovery(gatewayId)
  }
  const gw = getGatewayById(gatewayId)
  if (!gw) return 'Open'
  updateGateway(gatewayId, {
    consecutiveFailures: gw.consecutiveFailures + 1,
    circuitBreaker: 'Open',
    status: 'Failed',
  })
  return 'Open'
}
