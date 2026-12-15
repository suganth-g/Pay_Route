import type { GatewayHealthEvent, ManagedGateway } from '../types'
import { INITIAL_HEALTH_EVENTS } from '../data/phase5MockData'
import { getGateways, updateGateway } from './gatewayService'

const HEALTH_EVENTS_KEY = 'payroute_health_events_v1'

export function getHealthEvents(): GatewayHealthEvent[] {
  try {
    const raw = window.localStorage.getItem(HEALTH_EVENTS_KEY)
    if (!raw) {
      window.localStorage.setItem(
        HEALTH_EVENTS_KEY,
        JSON.stringify(INITIAL_HEALTH_EVENTS)
      )
      return [...INITIAL_HEALTH_EVENTS]
    }
    const parsed = JSON.parse(raw) as GatewayHealthEvent[]
    return Array.isArray(parsed) ? parsed : [...INITIAL_HEALTH_EVENTS]
  } catch {
    return [...INITIAL_HEALTH_EVENTS]
  }
}

export function runSimulatedHealthCheck(): {
  gateways: ManagedGateway[]
  events: GatewayHealthEvent[]
} {
  const gateways = getGateways()
  const newEvents: GatewayHealthEvent[] = []
  const nowIso = new Date().toISOString()

  for (const gw of gateways) {
    if (!gw.enabled) continue
    const jitter = Math.round((Math.random() - 0.5) * 40)
    const nextLatency = Math.max(150, gw.avgLatencyMs + jitter)
    const nextP95 = Math.round(nextLatency * 1.65)
    const nextScore = Math.max(
      60,
      Math.min(100, Math.round(gw.successRate - nextLatency / 120))
    )

    updateGateway(gw.id, {
      avgLatencyMs: nextLatency,
      p95LatencyMs: nextP95,
      healthScore: nextScore,
      lastHealthCheck: nowIso,
    })

    newEvents.push({
      id: `he-${Date.now().toString(36)}-${gw.id}`,
      gatewayId: gw.id,
      gatewayName: gw.name,
      timestamp: nowIso,
      previousStatus: gw.status,
      newStatus: gw.status,
      latencyMs: nextLatency,
      successRate: gw.successRate,
      note: `Simulated health probe completed (${nextLatency} ms)`,
    })
  }

  const combinedEvents = [...newEvents, ...getHealthEvents()].slice(0, 40)
  try {
    window.localStorage.setItem(HEALTH_EVENTS_KEY, JSON.stringify(combinedEvents))
  } catch {
    // Ignore storage quota errors
  }

  return {
    gateways: getGateways(),
    events: combinedEvents,
  }
}
