import type { ManagedPayment } from '../types'

export const MOCK_TODAY_ISO = new Date().toISOString().slice(0, 10)

export const managedPayments: ManagedPayment[] = []

export function getPaymentById(paymentId: string): ManagedPayment | undefined {
  return managedPayments.find((p) => p.paymentId === paymentId)
}
