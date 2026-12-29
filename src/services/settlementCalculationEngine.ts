import type { CurrencyCode } from '../types'
import type {
  FeeConfig,
  SettlementCalculationBreakdown,
} from '../types/settlement'

export const DEFAULT_FEE_CONFIG: FeeConfig = {
  gatewayFeePercent: 1.75,
  gatewayFeeFixedMinor: 200,
  platformFeePercent: 0.45,
  platformFeeFixedMinor: 50,
  otherDeductionMinor: 0,
  roundingMode: 'nearest',
}

export const GATEWAY_DEFAULT_FEE_MAP: Record<string, FeeConfig> = {
  'Gateway A': {
    gatewayFeePercent: 1.6,
    gatewayFeeFixedMinor: 150,
    platformFeePercent: 0.4,
    platformFeeFixedMinor: 50,
    otherDeductionMinor: 0,
    roundingMode: 'nearest',
  },
  'Gateway B': {
    gatewayFeePercent: 2.1,
    gatewayFeeFixedMinor: 250,
    platformFeePercent: 0.5,
    platformFeeFixedMinor: 50,
    otherDeductionMinor: 0,
    roundingMode: 'nearest',
  },
  'Gateway C': {
    gatewayFeePercent: 1.85,
    gatewayFeeFixedMinor: 200,
    platformFeePercent: 0.45,
    platformFeeFixedMinor: 50,
    otherDeductionMinor: 0,
    roundingMode: 'nearest',
  },
}

export function getDefaultFeeConfigForGateway(gateway: string): FeeConfig {
  return GATEWAY_DEFAULT_FEE_MAP[gateway] ?? { ...DEFAULT_FEE_CONFIG }
}

export function applyRounding(
  value: number,
  mode: FeeConfig['roundingMode']
): number {
  switch (mode) {
    case 'floor':
      return Math.floor(value)
    case 'ceil':
      return Math.ceil(value)
    default:
      return Math.round(value)
  }
}

export function validateFeeConfig(config: FeeConfig): string | null {
  if (config.gatewayFeePercent < 0 || config.gatewayFeePercent > 25) {
    return 'Gateway fee percentage must be between 0% and 25%.'
  }
  if (config.platformFeePercent < 0 || config.platformFeePercent > 15) {
    return 'Platform fee percentage must be between 0% and 15%.'
  }
  if (
    config.gatewayFeeFixedMinor < 0 ||
    config.platformFeeFixedMinor < 0 ||
    config.otherDeductionMinor < 0
  ) {
    return 'Fixed fees and deductions cannot be negative.'
  }
  return null
}

/**
 * Deterministic settlement calculation:
 * Gross Transaction Amount - Refund Amount - Gateway Fee - Platform Fee - Other Deductions = Net Settlement Amount
 * Note: Simulated frontend calculation only — never initiates bank transfers.
 */
export function calculateSettlementBreakdown(params: {
  grossAmountMinor: number
  refundAmountMinor?: number
  currency: CurrencyCode
  feeConfig?: FeeConfig
}): SettlementCalculationBreakdown {
  const config: FeeConfig = params.feeConfig ?? DEFAULT_FEE_CONFIG
  const gross = Math.max(0, Math.round(params.grossAmountMinor))
  const refund = Math.min(gross, Math.max(0, Math.round(params.refundAmountMinor ?? 0)))

  const netBeforeFees = Math.max(0, gross - refund)
  const rawGatewayFee =
    (netBeforeFees * config.gatewayFeePercent) / 100 + config.gatewayFeeFixedMinor
  const rawPlatformFee =
    (netBeforeFees * config.platformFeePercent) / 100 + config.platformFeeFixedMinor

  const gatewayFeeMinor =
    netBeforeFees === 0 ? 0 : Math.min(netBeforeFees, applyRounding(rawGatewayFee, config.roundingMode))
  const platformFeeMinor =
    netBeforeFees === 0
      ? 0
      : Math.min(
          Math.max(0, netBeforeFees - gatewayFeeMinor),
          applyRounding(rawPlatformFee, config.roundingMode)
        )
  const otherDeductionMinor =
    netBeforeFees === 0
      ? 0
      : Math.min(
          Math.max(0, netBeforeFees - gatewayFeeMinor - platformFeeMinor),
          Math.max(0, Math.round(config.otherDeductionMinor))
        )

  const exactFees =
    netBeforeFees === 0 ? 0 : rawGatewayFee + rawPlatformFee + config.otherDeductionMinor
  const roundedFees = gatewayFeeMinor + platformFeeMinor + otherDeductionMinor
  const roundingAdjustmentMinor = Number((roundedFees - exactFees).toFixed(2))

  const totalDeductionsMinor = refund + gatewayFeeMinor + platformFeeMinor + otherDeductionMinor
  const netSettlementMinor = Math.max(0, gross - totalDeductionsMinor)

  const explanation =
    `Gross ${(gross / 100).toFixed(2)} ${params.currency}` +
    ` - Refund ${(refund / 100).toFixed(2)}` +
    ` - Gateway Fee ${(gatewayFeeMinor / 100).toFixed(2)} (${config.gatewayFeePercent}% + ${(config.gatewayFeeFixedMinor / 100).toFixed(2)})` +
    ` - Platform Fee ${(platformFeeMinor / 100).toFixed(2)} (${config.platformFeePercent}% + ${(config.platformFeeFixedMinor / 100).toFixed(2)})` +
    (otherDeductionMinor > 0
      ? ` - Other Deductions ${(otherDeductionMinor / 100).toFixed(2)}`
      : '') +
    ` = Net Settlement ${(netSettlementMinor / 100).toFixed(2)} ${params.currency} (Simulated, rounding: ${config.roundingMode}).`

  return {
    currency: params.currency,
    grossAmountMinor: gross,
    refundAmountMinor: refund,
    gatewayFeeMinor,
    platformFeeMinor,
    otherDeductionMinor,
    totalDeductionsMinor,
    netSettlementMinor,
    roundingAdjustmentMinor,
    explanation,
    appliedConfig: { ...config },
  }
}
