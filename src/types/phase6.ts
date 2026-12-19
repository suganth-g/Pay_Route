import type { CurrencyCode, GatewayId, RoutingStrategy, SimulationPaymentMethod } from './index'

export type MerchantStatus =
  | 'Draft'
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Active'
  | 'Rejected'
  | 'Suspended'
  | 'Inactive'

export type MerchantCategory =
  | 'E-Commerce'
  | 'SaaS'
  | 'Food & Delivery'
  | 'Travel & Hospitality'
  | 'EdTech'
  | 'Fintech'
  | 'Retail'

export type VerificationDocStatus =
  | 'Uploaded'
  | 'Verified'
  | 'Rejected'
  | 'Needs Info'

export interface SimulatedVerificationDocument {
  id: string
  docType: 'Business Registration' | 'Tax Identification' | 'Address Proof'
  fileName: string
  uploadedAt: string
  status: VerificationDocStatus
}

export interface MerchantVerificationRecord {
  status: 'Not Submitted' | 'Pending' | 'Under Review' | 'Approved' | 'Rejected' | 'Needs Info'
  reviewerName?: string
  reviewedAt?: string
  comments: string
  checklist: {
    businessRegistrationVerified: boolean
    taxIdVerified: boolean
    addressProofVerified: boolean
    websiteChecked: boolean
  }
  documents: SimulatedVerificationDocument[]
  history: {
    id: string
    action: string
    actor: string
    comment: string
    timestamp: string
  }[]
}

export interface MerchantBusinessProfile {
  registeredBusinessName: string
  businessType: 'Private Limited' | 'LLP' | 'Sole Proprietorship' | 'Partnership' | 'Enterprise'
  industry: string
  registrationNumber: string
  website: string
  description: string
  contactPerson: string
  state: string
  city: string
  address: string
}

export interface ManagedMerchant {
  merchantId: string
  merchantName: string
  email: string
  contactPhone: string
  businessCategory: MerchantCategory
  registrationDate: string
  status: MerchantStatus
  preferredGateway: GatewayId
  country: string
  groupId?: string
  businessProfile?: MerchantBusinessProfile
  verification?: MerchantVerificationRecord
  isSimulated: true
}

export interface MerchantPaymentConfig {
  merchantId: string
  enabledMethods: {
    UPI: boolean
    'Credit Card': boolean
    'Debit Card': boolean
    'Net Banking': boolean
    Wallet: boolean
  }
  supportedCurrencies: CurrencyCode[]
  minTransactionMinor: number
  maxTransactionMinor: number
  dailyLimitMinor: number
  monthlyLimitMinor: number
  refundLimitMinor: number
  processingFeePercent: number
  settlementCycle: 'Instant' | 'T+1' | 'T+2'
  updatedAt: string
}

export interface MerchantRoutingConfig {
  merchantId: string
  defaultStrategy: RoutingStrategy
  assignedGatewayIds: string[]
  gatewayPriorities: Record<string, number>
  weightedDistribution: Record<string, number>
  backupGatewayId: string
  autoFailoverEnabled: boolean
  maxRetries: number
  supportedMethods: SimulationPaymentMethod[]
  currencyRoutingMap: Partial<Record<CurrencyCode, string>>
  updatedAt: string
}

export interface MerchantCombinedConfig {
  payment: MerchantPaymentConfig
  routing: MerchantRoutingConfig
}

export interface MerchantGroup {
  id: string
  name: string
  description: string
  merchantIds: string[]
  defaultStrategy: RoutingStrategy
  defaultFeePercent: number
  createdAt: string
}

export type MerchantAuditEventType =
  | 'MERCHANT_CREATED'
  | 'PROFILE_UPDATED'
  | 'STATUS_CHANGED'
  | 'VERIFICATION_ACTION'
  | 'GATEWAY_ASSIGNED'
  | 'ROUTING_UPDATED'
  | 'PAYMENT_CONFIG_UPDATED'
  | 'LIMITS_MODIFIED'
  | 'GROUP_UPDATED'

export interface MerchantAuditEntry {
  eventId: string
  merchantId: string
  merchantName: string
  eventType: MerchantAuditEventType
  description: string
  previousValue?: string
  newValue?: string
  timestamp: string
  actor: string
}

export interface MerchantNotificationItem {
  id: string
  merchantId: string
  merchantName: string
  eventType:
    | 'REGISTRATION'
    | 'SUBMITTED'
    | 'VERIFIED'
    | 'APPROVED'
    | 'REJECTED'
    | 'SUSPENDED'
    | 'CONFIG_UPDATED'
  title: string
  description: string
  timestamp: string
  path: string
}
