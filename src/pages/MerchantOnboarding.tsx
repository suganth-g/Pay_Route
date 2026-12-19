import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  FileCheck2,
  ShieldAlert,
} from 'lucide-react'
import type {
  CurrencyCode,
  MerchantBusinessProfile,
  MerchantCategory,
  SimulationPaymentMethod,
} from '../types'
import { getGateways } from '../services/gatewayService'
import {
  submitMerchantOnboarding,
  validateOnboardingStep,
  type OnboardingWizardData,
} from '../services/merchantOnboardingService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'

const STEPS = [
  { id: 1, label: 'Business Info' },
  { id: 2, label: 'Contact Info' },
  { id: 3, label: 'Verification' },
  { id: 4, label: 'Payment Config' },
  { id: 5, label: 'Review & Submit' },
]

const CATEGORIES: MerchantCategory[] = [
  'E-Commerce',
  'SaaS',
  'Food & Delivery',
  'Travel & Hospitality',
  'EdTech',
  'Fintech',
  'Retail',
]

const BUSINESS_TYPES: MerchantBusinessProfile['businessType'][] = [
  'Private Limited',
  'LLP',
  'Sole Proprietorship',
  'Partnership',
  'Enterprise',
]

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP']
const METHODS: SimulationPaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Wallet',
]

export default function MerchantOnboarding() {
  const navigate = useNavigate()
  const gateways = useMemo(() => getGateways(), [])

  const [step, setStep] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<OnboardingWizardData>({
    merchantName: '',
    registeredBusinessName: '',
    businessType: 'Private Limited',
    industry: 'Digital Commerce',
    businessCategory: 'E-Commerce',
    registrationNumber: 'SIM-REG-2026-001',
    website: 'https://merchant-demo.sim',
    description: '',
    contactPerson: '',
    email: '',
    contactPhone: '+91-98000-00000',
    country: 'IN',
    state: 'Karnataka',
    city: 'Bengaluru',
    address: '',
    businessRegFile: 'sim_business_registration.pdf',
    taxIdFile: 'sim_tax_certificate.pdf',
    addressProofFile: 'sim_office_address_proof.pdf',
    supportedCurrencies: ['INR', 'USD'],
    supportedMethods: ['UPI', 'Credit Card', 'Debit Card'],
    minAmountMajor: '1',
    maxAmountMajor: '500000',
    assignedGatewayId: gateways[0]?.id ?? 'gw-razorpay',
    processingFeePercent: '1.85',
  })

  const handleNext = () => {
    const err = validateOnboardingStep(step, data)
    if (err) {
      setError(err)
      return
    }
    setError(null)
    setStep((s) => Math.min(5, s + 1))
  }

  const handleSubmit = (asDraft: boolean) => {
    const res = submitMerchantOnboarding(data, asDraft)
    if (!res.success || !res.merchant) {
      setError(res.error ?? 'Failed to submit onboarding application.')
      return
    }
    navigate(`/merchants/${res.merchant.merchantId}`)
  }

  const toggleCurrency = (c: CurrencyCode) => {
    setData((prev) => ({
      ...prev,
      supportedCurrencies: prev.supportedCurrencies.includes(c)
        ? prev.supportedCurrencies.filter((x) => x !== c)
        : [...prev.supportedCurrencies, c],
    }))
  }

  const toggleMethod = (m: SimulationPaymentMethod) => {
    setData((prev) => ({
      ...prev,
      supportedMethods: prev.supportedMethods.includes(m)
        ? prev.supportedMethods.filter((x) => x !== m)
        : [...prev.supportedMethods, m],
    }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Merchant Onboarding Wizard"
          description="5-step simulated merchant onboarding workflow with verification placeholders and payment configuration."
        />
        <Link
          to="/merchants"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3.5 py-2 text-xs font-medium text-navy-700 hover:bg-surface-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Merchants
        </Link>
      </div>

      {/* Safety Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-surface-300 bg-surface-50 px-4 py-3 text-xs text-navy-600">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
        <span>
          <strong>Simulated Onboarding Only:</strong> Use dummy business registration numbers
          and simulated document filenames. Do not upload real identity documents or bank credentials.
        </span>
      </div>

      {/* Stepper */}
      <Card className="p-4">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STEPS.map((s) => {
            const isCurrent = s.id === step
            const isDone = s.id < step
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.id < step) {
                      setError(null)
                      setStep(s.id)
                    }
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'border-primary-500 bg-primary-50 text-primary-800'
                      : isDone
                        ? 'border-success-200 bg-success-50 text-success-800'
                        : 'border-surface-200 bg-surface-50 text-navy-500'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success-600" />
                  ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-200 text-[11px] font-bold">
                      {s.id}
                    </span>
                  )}
                  <span className="truncate">{s.label}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </Card>

      <Card className="p-6">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs font-medium text-danger-700"
          >
            {error}
          </div>
        )}

        {/* Step 1: Business Information */}
        {step === 1 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-navy-900">
              Step 1: Business Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Business Name *
                </label>
                <input
                  type="text"
                  value={data.merchantName}
                  onChange={(e) => setData({ ...data, merchantName: e.target.value })}
                  placeholder="e.g. Horizon Pay Retail"
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Registered Legal Name *
                </label>
                <input
                  type="text"
                  value={data.registeredBusinessName}
                  onChange={(e) =>
                    setData({ ...data, registeredBusinessName: e.target.value })
                  }
                  placeholder="e.g. Horizon Pay Retail Pvt. Ltd."
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Business Type
                </label>
                <select
                  value={data.businessType}
                  onChange={(e) =>
                    setData({
                      ...data,
                      businessType: e.target.value as MerchantBusinessProfile['businessType'],
                    })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {BUSINESS_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Category & Industry
                </label>
                <select
                  value={data.businessCategory}
                  onChange={(e) =>
                    setData({
                      ...data,
                      businessCategory: e.target.value as MerchantCategory,
                    })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Dummy Registration Number *
                </label>
                <input
                  type="text"
                  value={data.registrationNumber}
                  onChange={(e) =>
                    setData({ ...data, registrationNumber: e.target.value })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Business Website
                </label>
                <input
                  type="url"
                  value={data.website}
                  onChange={(e) => setData({ ...data, website: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Business Description
              </label>
              <textarea
                rows={3}
                value={data.description}
                onChange={(e) => setData({ ...data, description: e.target.value })}
                placeholder="Describe products, services, and expected payment mix"
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 2: Contact Information */}
        {step === 2 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-navy-900">
              Step 2: Contact Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Contact Person *
                </label>
                <input
                  type="text"
                  value={data.contactPerson}
                  onChange={(e) => setData({ ...data, contactPerson: e.target.value })}
                  placeholder="e.g. Rohan Sharma"
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Email *
                </label>
                <input
                  type="email"
                  value={data.email}
                  onChange={(e) => setData({ ...data, email: e.target.value })}
                  placeholder="ops@horizonpay.sim"
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Phone *
                </label>
                <input
                  type="text"
                  value={data.contactPhone}
                  onChange={(e) => setData({ ...data, contactPhone: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Country
                </label>
                <input
                  type="text"
                  value={data.country}
                  onChange={(e) => setData({ ...data, country: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  State
                </label>
                <input
                  type="text"
                  value={data.state}
                  onChange={(e) => setData({ ...data, state: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  City *
                </label>
                <input
                  type="text"
                  value={data.city}
                  onChange={(e) => setData({ ...data, city: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-700">
                Business Address *
              </label>
              <input
                type="text"
                value={data.address}
                onChange={(e) => setData({ ...data, address: e.target.value })}
                placeholder="Street, building, postal code"
                className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 3: Business Verification (Simulated Documents) */}
        {step === 3 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-navy-900">
              Step 3: Simulated Document Verification
            </h2>
            <p className="text-navy-500">
              Select or enter simulated document placeholders. No real legal KYC files are uploaded.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  label: 'Business Registration Document *',
                  key: 'businessRegFile' as const,
                },
                {
                  label: 'Tax Identification Document *',
                  key: 'taxIdFile' as const,
                },
                {
                  label: 'Address Proof Document *',
                  key: 'addressProofFile' as const,
                },
              ].map((doc) => (
                <div
                  key={doc.key}
                  className="rounded-xl border border-dashed border-surface-300 bg-surface-50 p-4"
                >
                  <FileCheck2 className="h-6 w-6 text-primary-600" />
                  <label className="mt-2 block font-semibold text-navy-800">
                    {doc.label}
                  </label>
                  <input
                    type="text"
                    value={data[doc.key]}
                    onChange={(e) => setData({ ...data, [doc.key]: e.target.value })}
                    className="mt-2 w-full rounded-md border border-surface-300 px-2.5 py-1.5 font-mono text-xs"
                  />
                  <span className="mt-2 inline-block rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-semibold text-success-700">
                    Simulated Ready
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Payment Configuration */}
        {step === 4 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-navy-900">
              Step 4: Payment & Gateway Configuration
            </h2>
            <div>
              <span className="mb-1.5 block font-medium text-navy-700">
                Supported Currencies *
              </span>
              <div className="flex flex-wrap gap-2">
                {CURRENCIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCurrency(c)}
                    className={`rounded-md border px-3 py-1.5 font-semibold ${
                      data.supportedCurrencies.includes(c)
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-surface-300 bg-surface-50 text-navy-600'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block font-medium text-navy-700">
                Supported Payment Methods *
              </span>
              <div className="flex flex-wrap gap-2">
                {METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMethod(m)}
                    className={`rounded-md border px-3 py-1.5 font-semibold ${
                      data.supportedMethods.includes(m)
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-surface-300 bg-surface-50 text-navy-600'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Min Limit (Major)
                </label>
                <input
                  type="number"
                  min="0"
                  value={data.minAmountMajor}
                  onChange={(e) => setData({ ...data, minAmountMajor: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Max Limit (Major)
                </label>
                <input
                  type="number"
                  min="1"
                  value={data.maxAmountMajor}
                  onChange={(e) => setData({ ...data, maxAmountMajor: e.target.value })}
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Processing Fee (%)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={data.processingFeePercent}
                  onChange={(e) =>
                    setData({ ...data, processingFeePercent: e.target.value })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-navy-700">
                  Primary Gateway
                </label>
                <select
                  value={data.assignedGatewayId}
                  onChange={(e) =>
                    setData({ ...data, assignedGatewayId: e.target.value })
                  }
                  className="w-full rounded-lg border border-surface-300 px-3 py-2 text-sm"
                >
                  {gateways.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Review & Submission */}
        {step === 5 && (
          <div className="space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-navy-900">
              Step 5: Review & Submit Merchant Application
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-navy-900">Business & Contact</h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-primary-600 hover:underline"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="mt-2 space-y-1 text-navy-700">
                  <div>
                    <span className="text-navy-500">Business:</span>{' '}
                    <strong>{data.merchantName}</strong> ({data.registeredBusinessName})
                  </div>
                  <div>
                    <span className="text-navy-500">Type / Category:</span>{' '}
                    {data.businessType} · {data.businessCategory}
                  </div>
                  <div>
                    <span className="text-navy-500">Contact:</span>{' '}
                    {data.contactPerson} · {data.email} · {data.contactPhone}
                  </div>
                  <div>
                    <span className="text-navy-500">Location:</span>{' '}
                    {data.address}, {data.city}, {data.state}, {data.country}
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-navy-900">
                    Verification & Payment Config
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-1 text-primary-600 hover:underline"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="mt-2 space-y-1 text-navy-700">
                  <div>
                    <span className="text-navy-500">Simulated Docs:</span>{' '}
                    {data.businessRegFile}, {data.taxIdFile}, {data.addressProofFile}
                  </div>
                  <div>
                    <span className="text-navy-500">Currencies:</span>{' '}
                    {data.supportedCurrencies.join(', ')}
                  </div>
                  <div>
                    <span className="text-navy-500">Methods:</span>{' '}
                    {data.supportedMethods.join(', ')}
                  </div>
                  <div>
                    <span className="text-navy-500">Limits & Fee:</span>{' '}
                    {data.minAmountMajor} – {data.maxAmountMajor} · Fee{' '}
                    {data.processingFeePercent}%
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-surface-200 pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError(null)
              setStep((s) => Math.max(1, s - 1))
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 px-4 py-2 text-xs font-medium text-navy-700 hover:bg-surface-100 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          <div className="flex items-center gap-2">
            {step === 5 && (
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                className="rounded-lg border border-surface-300 bg-surface-50 px-4 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
              >
                Save as Draft
              </button>
            )}
            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
              >
                Next Step
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-success-600 px-4 py-2 text-xs font-semibold text-white hover:bg-success-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Submit Application
              </button>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}
