import type { FinancialUnit } from '../types/filing'

const UNIT_MULTIPLIERS: Record<FinancialUnit, number> = {
  rupees: 1,
  lakhs: 100_000,
  crores: 10_000_000,
}

/**
 * Converts a financial amount from its original unit (`rupees`, `lakhs`, or `crores`)
 * into INR. Rounds to 2 decimal places to prevent IEEE-754 floating-point artifacts
 * (e.g. `18.4 * 100000` or `6.38 * 10000000`).
 */
export function convertToInr(amount: number, unit: FinancialUnit): number {
  const multiplier = UNIT_MULTIPLIERS[unit]
  return Math.round(amount * multiplier * 100) / 100
}

/**
 * Converts an INR amount to lakhs (1 lakh = 100,000 INR) for display/charting.
 */
export function inrToLakhs(amountInr: number): number {
  return amountInr / 100_000
}

/**
 * Formats an INR amount into a compact Indian financial string (e.g. ₹18.4L, ₹6.38Cr, -₹3.1L).
 */
export function formatCompactInr(amountInr: number): string {
  const sign = amountInr < 0 ? '-' : ''
  const abs = Math.abs(amountInr)

  if (abs >= 10_000_000) {
    const crores = abs / 10_000_000
    return `${sign}₹${Number(crores.toFixed(2))}Cr`
  }

  if (abs >= 100_000) {
    const lakhs = abs / 100_000
    return `${sign}₹${Number(lakhs.toFixed(2))}L`
  }

  return `${sign}₹${abs.toLocaleString('en-IN')}`
}

/**
 * Formats an exact INR amount with Indian digit grouping (e.g. ₹18,40,000).
 */
export function formatExactInr(amountInr: number): string {
  const sign = amountInr < 0 ? '-' : ''
  const abs = Math.abs(amountInr)
  return `${sign}₹${abs.toLocaleString('en-IN')}`
}
