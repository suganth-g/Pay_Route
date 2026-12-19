import type {
  FailoverConfig,
  FailoverEvent,
  GatewayHealthEvent,
  ManagedGateway,
  RoutingRule,
} from '../types'

export const INITIAL_MANAGED_GATEWAYS: ManagedGateway[] = []

export const INITIAL_ROUTING_RULES: RoutingRule[] = []

export const INITIAL_FAILOVER_CONFIG: FailoverConfig = {
  primaryGatewayId: '',
  backupGatewayId: '',
  maxRetries: 2,
  retryDelayMs: 400,
  exponentialBackoff: true,
  timeoutMs: 3000,
  circuitBreakerFailureThreshold: 3,
  recoveryCheckIntervalSec: 30,
}

export const INITIAL_FAILOVER_EVENTS: FailoverEvent[] = []

export const INITIAL_HEALTH_EVENTS: GatewayHealthEvent[] = []
