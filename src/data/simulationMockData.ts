import type {
  GatewayId,
  SimulatedRefund,
  SimulatedTransaction,
  SimulationPaymentMethod,
} from '../types'

export const SIMULATION_GATEWAYS: {
  id: GatewayId
  label: string
  baseLatencyMs: number
  region: string
}[] = [
  { id: 'Gateway A', label: 'Gateway A (Primary UPI/Cards)', baseLatencyMs: 320, region: 'ap-south-1' },
  { id: 'Gateway B', label: 'Gateway B (Global Cards/NetBanking)', baseLatencyMs: 410, region: 'ap-south-1' },
  { id: 'Gateway C', label: 'Gateway C (Wallet/Fallback)', baseLatencyMs: 280, region: 'ap-southeast-1' },
]

export const METHOD_METADATA_LABELS: Record<SimulationPaymentMethod, string> = {
  UPI: 'Simulated UPI Handle · test@okaxis',
  'Credit Card': 'Simulated Card Metadata · Visa Test •••• 4242',
  'Debit Card': 'Simulated Card Metadata · RuPay Test •••• 1111',
  'Net Banking': 'Simulated Bank Metadata · Test National Bank',
  Wallet: 'Simulated Wallet Metadata · PayTest Wallet',
}

export const INITIAL_SIMULATED_TRANSACTIONS: SimulatedTransaction[] = []

export const INITIAL_SIMULATED_REFUNDS: SimulatedRefund[] = []
