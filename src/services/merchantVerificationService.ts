import type {
  ManagedMerchant,
  MerchantVerificationRecord,
  VerificationDocStatus,
} from '../types'
import { getMerchantById, getMerchants, updateMerchant } from './merchantService'
import {
  addMerchantNotification,
  appendMerchantAuditLog,
} from './merchantAuditService'

export function getPendingVerificationMerchants(): ManagedMerchant[] {
  return getMerchants().filter(
    (m) =>
      m.status === 'Pending' ||
      m.status === 'Under Review' ||
      m.status === 'Draft' ||
      m.verification?.status === 'Needs Info' ||
      m.verification?.status === 'Pending' ||
      m.verification?.status === 'Under Review'
  )
}

export function ensureVerificationRecord(
  merchant: ManagedMerchant
): MerchantVerificationRecord {
  if (merchant.verification) return merchant.verification
  return {
    status: merchant.status === 'Active' ? 'Approved' : 'Pending',
    comments: 'Simulated verification record initialized.',
    checklist: {
      businessRegistrationVerified: merchant.status === 'Active',
      taxIdVerified: merchant.status === 'Active',
      addressProofVerified: merchant.status === 'Active',
      websiteChecked: merchant.status === 'Active',
    },
    documents: [
      {
        id: `doc-${merchant.merchantId}-default`,
        docType: 'Business Registration',
        fileName: `${merchant.merchantId.toLowerCase()}_registration_sim.pdf`,
        uploadedAt: merchant.registrationDate,
        status: merchant.status === 'Active' ? 'Verified' : 'Uploaded',
      },
    ],
    history: [],
  }
}

export function updateVerificationChecklist(
  merchantId: string,
  checklist: MerchantVerificationRecord['checklist']
): ManagedMerchant | null {
  const merchant = getMerchantById(merchantId)
  if (!merchant) return null
  const current = ensureVerificationRecord(merchant)
  const updatedVerification: MerchantVerificationRecord = {
    ...current,
    status: 'Under Review',
    checklist,
  }
  return updateMerchant(merchantId, {
    status:
      merchant.status === 'Pending' || merchant.status === 'Draft'
        ? 'Under Review'
        : merchant.status,
    verification: updatedVerification,
  })
}

export function reviewMerchantApplication(input: {
  merchantId: string
  decision: 'Approve' | 'Reject' | 'Request Info'
  comments: string
  reviewerName?: string
  checklist?: MerchantVerificationRecord['checklist']
}): { success: boolean; error?: string; merchant?: ManagedMerchant } {
  const merchant = getMerchantById(input.merchantId)
  if (!merchant) {
    return { success: false, error: 'Merchant not found.' }
  }
  if (
    (input.decision === 'Reject' || input.decision === 'Request Info') &&
    !input.comments.trim()
  ) {
    return {
      success: false,
      error: 'Review comments are required when rejecting or requesting additional information.',
    }
  }

  const nowIso = new Date().toISOString()
  const reviewer = input.reviewerName?.trim() || 'Admin (Simulated Reviewer)'
  const prev = ensureVerificationRecord(merchant)
  const nextChecklist = input.checklist ?? prev.checklist

  const docStatus: VerificationDocStatus =
    input.decision === 'Approve'
      ? 'Verified'
      : input.decision === 'Reject'
        ? 'Rejected'
        : 'Needs Info'

  const nextVerifStatus: MerchantVerificationRecord['status'] =
    input.decision === 'Approve'
      ? 'Approved'
      : input.decision === 'Reject'
        ? 'Rejected'
        : 'Needs Info'

  const nextMerchantStatus =
    input.decision === 'Approve'
      ? 'Active'
      : input.decision === 'Reject'
        ? 'Rejected'
        : 'Under Review'

  const updatedVerification: MerchantVerificationRecord = {
    ...prev,
    status: nextVerifStatus,
    reviewerName: reviewer,
    reviewedAt: nowIso,
    comments: input.comments.trim() || 'Approved in simulated verification.',
    checklist:
      input.decision === 'Approve'
        ? {
            businessRegistrationVerified: true,
            taxIdVerified: true,
            addressProofVerified: true,
            websiteChecked: true,
          }
        : nextChecklist,
    documents: prev.documents.map((d) => ({ ...d, status: docStatus })),
    history: [
      {
        id: `vh-${Date.now().toString(36)}`,
        action: input.decision,
        actor: reviewer,
        comment: input.comments.trim() || `${input.decision} completed.`,
        timestamp: nowIso,
      },
      ...prev.history,
    ],
  }

  const updated = updateMerchant(merchant.merchantId, {
    status: nextMerchantStatus,
    verification: updatedVerification,
  })

  if (!updated) {
    return { success: false, error: 'Failed to update merchant verification.' }
  }

  appendMerchantAuditLog({
    merchantId: merchant.merchantId,
    merchantName: merchant.merchantName,
    eventType: 'VERIFICATION_ACTION',
    description: `Verification decision: ${input.decision}. ${input.comments.trim()}`,
    previousValue: prev.status,
    newValue: nextVerifStatus,
    actor: reviewer,
  })

  addMerchantNotification({
    merchantId: merchant.merchantId,
    merchantName: merchant.merchantName,
    eventType:
      input.decision === 'Approve'
        ? 'APPROVED'
        : input.decision === 'Reject'
          ? 'REJECTED'
          : 'VERIFIED',
    title: `Verification ${input.decision}: ${merchant.merchantName}`,
    description: input.comments.trim() || `Status updated to ${nextMerchantStatus}`,
    path: `/merchants/${merchant.merchantId}`,
  })

  return { success: true, merchant: updated }
}
