const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

/**
 * Formats an integer paise amount into Indian Rupees (e.g., 125050 -> "₹1,250.50").
 */
export function formatInrFromPaise(paise: number, compact = false): string {
  const rupees = paise / 100
  return compact ? inrCompactFormatter.format(rupees) : inrFormatter.format(rupees)
}

/**
 * Formats large rupee amounts concisely for chart axes (e.g., ₹2.4L, ₹45K).
 */
export function formatInrAxisFromPaise(paise: number): string {
  const rupees = paise / 100
  if (rupees >= 10000000) {
    return `₹${(rupees / 10000000).toFixed(1)}Cr`
  }
  if (rupees >= 100000) {
    return `₹${(rupees / 100000).toFixed(1)}L`
  }
  if (rupees >= 1000) {
    return `₹${(rupees / 1000).toFixed(0)}K`
  }
  return `₹${rupees}`
}

export type SupportedCurrency = 'INR' | 'USD' | 'EUR' | 'GBP'

const currencyLocaleMap: Record<SupportedCurrency, string> = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'en-IE',
  GBP: 'en-GB',
}

/**
 * Formats an integer minor-unit amount (paise/cents/pence) into the requested currency.
 */
export function formatCurrencyFromMinor(
  amountMinor: number,
  currency: SupportedCurrency = 'INR'
): string {
  const major = amountMinor / 100
  return new Intl.NumberFormat(currencyLocaleMap[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major)
}
