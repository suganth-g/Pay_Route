import type {
  RefundRequestInput,
  SimulatedRefund,
  SimulatedTransaction,
} from '../types'
import { INITIAL_SIMULATED_REFUNDS } from '../data/simulationMockData'
import {
  getTransactionById,
  getTransactions,
  updateTransactionStatus,
} from './simulationService'

const REFUNDS_STORAGE_KEY = 'payroute_simulated_refunds_v1'

function safeReadRefunds(): SimulatedRefund[] {
  try {
    const raw = window.localStorage.getItem(REFUNDS_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(
        REFUNDS_STORAGE_KEY,
        JSON.stringify(INITIAL_SIMULATED_REFUNDS)
      )
      return [...INITIAL_SIMULATED_REFUNDS]
    }
    const parsed = JSON.parse(raw) as SimulatedRefund[]
    return Array.isArray(parsed) ? parsed : [...INITIAL_SIMULATED_REFUNDS]
  } catch {
    return [...INITIAL_SIMULATED_REFUNDS]
  }
}

function saveRefunds(refunds: SimulatedRefund[]): void {
  try {
    window.localStorage.setItem(REFUNDS_STORAGE_KEY, JSON.stringify(refunds))
  } catch {
    // Ignore storage quota errors in simulated mode
  }
}

export function getRefunds(): SimulatedRefund[] {
  return safeReadRefunds()
}

export function getRefundableAmountMinor(txn: SimulatedTransaction): number {
  return Math.max(0, txn.amountMinor - txn.refundedAmountMinor)
}

export function isTransactionEligibleForRefund(txn: SimulatedTransaction): boolean {
  const eligibleStatuses = new Set([
    'Payment Successful',
    'Refund Initiated',
    'Refund Completed',
  ])
  return eligibleStatuses.has(txn.status) && getRefundableAmountMinor(txn) > 0
}

export function getEligibleTransactionsForRefund(): SimulatedTransaction[] {
  return getTransactions().filter(isTransactionEligibleForRefund)
}

export function validateRefundRequest(
  txn: SimulatedTransaction | undefined,
  refundAmountMinor: number
): string | null {
  if (!txn) {
    return 'Please select a simulated transaction to refund.'
  }
  if (
    txn.status === 'Payment Failed' ||
    txn.status === 'Payment Timeout' ||
    txn.status === 'Payment Pending' ||
    txn.status === 'Payment Reversed'
  ) {
    return `Transactions with status "${txn.status}" cannot be refunded.`
  }
  const remaining = getRefundableAmountMinor(txn)
  if (remaining <= 0) {
    return 'This transaction has already been fully refunded. Duplicate full refunds are not allowed.'
  }
  if (!Number.isFinite(refundAmountMinor) || refundAmountMinor <= 0) {
    return 'Refund amount must be greater than zero.'
  }
  if (refundAmountMinor > remaining) {
    return 'Refund amount cannot exceed the remaining refundable balance.'
  }
  return null
}

export interface RefundSimulationOutcome {
  success: boolean
  error?: string
  refund?: SimulatedRefund
}

export function initiateSimulatedRefund(
  input: RefundRequestInput
): RefundSimulationOutcome {
  const txn = getTransactionById(input.transactionId)
  const validationError = validateRefundRequest(txn, input.refundAmountMinor)

  if (validationError || !txn) {
    return {
      success: false,
      error: validationError ?? 'Transaction not found.',
    }
  }

  const now = new Date()
  const refundId = `RFD-SIM-${Math.floor(1000 + Math.random() * 9000)}`
  const refundReferenceId = `REF-RFD-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(10 + Math.random() * 89)}`

  const newRefund: SimulatedRefund = {
    refundId,
    refundReferenceId,
    transactionId: txn.id,
    transactionReferenceId: txn.referenceId,
    merchantName: txn.merchantName,
    originalAmountMinor: txn.amountMinor,
    refundAmountMinor: input.refundAmountMinor,
    currency: txn.currency,
    refundType: input.refundType,
    reason: input.reason.trim() || 'Merchant-initiated simulated refund',
    status: 'Completed',
    createdAt: now.toISOString(),
    completedAt: new Date(now.getTime() + 900).toISOString(),
    isSimulated: true,
  }

  const nextRefunds = [newRefund, ...safeReadRefunds()]
  saveRefunds(nextRefunds)

  const newRefundedTotal = txn.refundedAmountMinor + input.refundAmountMinor
  updateTransactionStatus(
    txn.id,
    'Refund Initiated',
    `Simulated ${input.refundType.toLowerCase()} refund (${refundId}) initiated.`,
    { refundedAmountMinor: newRefundedTotal }
  )
  updateTransactionStatus(
    txn.id,
    'Refund Completed',
    `Simulated refund ${refundId} settled (${newRefundedTotal >= txn.amountMinor ? 'Full' : 'Partial'}).`,
    {
      refundedAmountMinor: newRefundedTotal,
      gatewayResponseCode: 'GW_200_REFUNDED',
    }
  )

  return {
    success: true,
    refund: newRefund,
  }
}
