import type {
  CurrencyCode,
  GatewayId,
  ManagedMerchant,
  MerchantBusinessProfile,
  MerchantCategory,
  SimulatedVerificationDocument,
  SimulationPaymentMethod,
} from '../types'
import {
  createMerchant,
  getMerchants,
  validateMerchantInput,
} from './merchantService'
import {
  createDefaultMerchantConfig,
  saveMerchantPaymentConfig,
  saveMerchantRoutingConfig,
} from './merchantConfigurationService'
import {
  addMerchantNotification,
  appendMerchantAuditLog,
} from './merchantAuditService'

export interface OnboardingWizardData {
  // Step 1: Business Info
  merchantName: string
  registeredBusinessName: string
  businessType: MerchantBusinessProfile['businessType']
  industry: string
  businessCategory: MerchantCategory
  registrationNumber: string
  website: string
  description: string
  // Step 2: Contact Info
  contactPerson: string
  email: string
  contactPhone: string
  country: string
  state: string
  city: string
  address: string
  // Step 3: Verification Docs (Simulated)
  businessRegFile: string
  taxIdFile: string
  addressProofFile: string
  // Step 4: Payment Config
  supportedCurrencies: CurrencyCode[]
  supportedMethods: SimulationPaymentMethod[]
  minAmountMajor: string
  maxAmountMajor: string
  assignedGatewayId: string
  processingFeePercent: string
}

export function validateOnboardingStep(
  step: number,
  data: OnboardingWizardData
): string | null {
  if (step === 1) {
    if (!data.merchantName.trim()) return 'Business Name is required.'
    if (!data.registeredBusinessName.trim()) {
      return 'Registered Business Name is required.'
    }
    if (!data.registrationNumber.trim()) {
      return 'Dummy Business Registration Number is required.'
    }
    return null
  }

  if (step === 2) {
    if (!data.contactPerson.trim()) return 'Contact Person is required.'
    if (!data.email.trim()) return 'Email address is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
      return 'Enter a valid email address.'
    }
    if (!data.contactPhone.trim()) return 'Contact Phone is required.'
    if (!data.city.trim() || !data.address.trim()) {
      return 'City and Business Address are required.'
    }
    return null
  }

  if (step === 3) {
    if (
      !data.businessRegFile.trim() ||
      !data.taxIdFile.trim() ||
      !data.addressProofFile.trim()
    ) {
      return 'Upload simulated placeholders for all 3 verification documents.'
    }
    return null
  }

  if (step === 4) {
    if (data.supportedCurrencies.length === 0) {
      return 'Select at least one currency.'
    }
    if (data.supportedMethods.length === 0) {
      return 'Select at least one payment method.'
    }
    const min = Number(data.minAmountMajor)
    const max = Number(data.maxAmountMajor)
    const fee = Number(data.processingFeePercent)
    if (!Number.isFinite(min) || min < 0 || !Number.isFinite(max) || max <= 0) {
      return 'Enter valid transaction limits.'
    }
    if (min > max) return 'Minimum amount cannot exceed maximum amount.'
    if (!Number.isFinite(fee) || fee < 0 || fee > 25) {
      return 'Processing fee must be between 0% and 25%.'
    }
    return null
  }

  return null
}

function generateMerchantId(): string {
  const existing = getMerchants()
  let num = 108 + existing.length
  while (existing.some((m) => m.merchantId === `MER-${num}`)) {
    num += 1
  }
  return `MER-${num}`
}

export function submitMerchantOnboarding(
  data: OnboardingWizardData,
  asDraft = false
): { success: boolean; error?: string; merchant?: ManagedMerchant } {
  for (let s = 1; s <= 4; s++) {
    const stepErr = validateOnboardingStep(s, data)
    if (stepErr) return { success: false, error: `Step ${s}: ${stepErr}` }
  }

  const merchantId = generateMerchantId()
  const nowIso = new Date().toISOString()

  const docs: SimulatedVerificationDocument[] = [
    {
      id: `doc-${merchantId}-1`,
      docType: 'Business Registration',
      fileName: data.businessRegFile.trim(),
      uploadedAt: nowIso,
      status: 'Uploaded',
    },
    {
      id: `doc-${merchantId}-2`,
      docType: 'Tax Identification',
      fileName: data.taxIdFile.trim(),
      uploadedAt: nowIso,
      status: 'Uploaded',
    },
    {
      id: `doc-${merchantId}-3`,
      docType: 'Address Proof',
      fileName: data.addressProofFile.trim(),
      uploadedAt: nowIso,
      status: 'Uploaded',
    },
  ]

  const input: Omit<ManagedMerchant, 'registrationDate' | 'isSimulated'> = {
    merchantId,
    merchantName: data.merchantName.trim(),
    email: data.email.trim(),
    contactPhone: data.contactPhone.trim(),
    businessCategory: data.businessCategory,
    status: asDraft ? 'Draft' : 'Pending',
    preferredGateway: 'Gateway A' as GatewayId,
    country: data.country.trim() || 'IN',
    businessProfile: {
      registeredBusinessName: data.registeredBusinessName.trim(),
      businessType: data.businessType,
      industry: data.industry.trim() || data.businessCategory,
      registrationNumber: data.registrationNumber.trim(),
      website: data.website.trim() || 'https://merchant.sim',
      description: data.description.trim() || 'Simulated onboarded merchant',
      contactPerson: data.contactPerson.trim(),
      state: data.state.trim(),
      city: data.city.trim(),
      address: data.address.trim(),
    },
    verification: {
      status: asDraft ? 'Not Submitted' : 'Pending',
      comments: asDraft
        ? 'Saved as onboarding draft.'
        : 'Application submitted for simulated administrative review.',
      checklist: {
        businessRegistrationVerified: false,
        taxIdVerified: false,
        addressProofVerified: false,
        websiteChecked: false,
      },
      documents: docs,
      history: [
        {
          id: `vh-${merchantId}-1`,
          action: asDraft ? 'Saved Draft' : 'Submitted',
          actor: data.contactPerson.trim(),
          comment: asDraft
            ? 'Draft created in onboarding wizard.'
            : 'Onboarding application submitted.',
          timestamp: nowIso,
        },
      ],
    },
  }

  const validationError = validateMerchantInput(input)
  if (validationError) {
    return { success: false, error: validationError }
  }

  const created = createMerchant(input)

  const defaults = createDefaultMerchantConfig(merchantId)
  saveMerchantPaymentConfig(merchantId, {
    ...defaults.payment,
    supportedCurrencies: data.supportedCurrencies,
    minTransactionMinor: Math.round(Number(data.minAmountMajor) * 100),
    maxTransactionMinor: Math.round(Number(data.maxAmountMajor) * 100),
    processingFeePercent: Number(data.processingFeePercent),
    enabledMethods: {
      UPI: data.supportedMethods.includes('UPI'),
      'Credit Card': data.supportedMethods.includes('Credit Card'),
      'Debit Card': data.supportedMethods.includes('Debit Card'),
      'Net Banking': data.supportedMethods.includes('Net Banking'),
      Wallet: data.supportedMethods.includes('Wallet'),
    },
  })

  if (data.assignedGatewayId) {
    saveMerchantRoutingConfig(merchantId, {
      ...defaults.routing,
      assignedGatewayIds: [data.assignedGatewayId],
      supportedMethods: data.supportedMethods,
    })
  }

  if (!asDraft) {
    appendMerchantAuditLog({
      merchantId,
      merchantName: created.merchantName,
      eventType: 'VERIFICATION_ACTION',
      description: 'Onboarding application submitted to verification queue.',
      newValue: 'Pending',
    })
    addMerchantNotification({
      merchantId,
      merchantName: created.merchantName,
      eventType: 'SUBMITTED',
      title: `Application Submitted: ${created.merchantName}`,
      description: `${merchantId} awaiting verification review.`,
      path: '/merchants/verification',
    })
  }

  return { success: true, merchant: created }
}
