export interface DateNormalizationResult {
  original: string
  isoDate: string | null
  format: 'iso' | 'dmy' | 'invalid'
  isValid: boolean
  error?: string
}

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/
const DMY_DATE_REGEX = /^(\d{2})\/(\d{2})\/(\d{4})$/

/**
 * Checks whether a calendar date (year, month 1-12, day 1-31) actually exists.
 * Avoids JavaScript Date's silent rollover (e.g. Feb 30 -> Mar 2).
 */
function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }
  const probe = new Date(Date.UTC(year, month - 1, day))
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  )
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * Normalizes supported date strings (`YYYY-MM-DD` or `DD/MM/YYYY`) into ISO `YYYY-MM-DD`.
 * Never guesses ambiguous formats; reports invalid dates explicitly.
 */
export function normalizeFilingDate(rawDate: string): DateNormalizationResult {
  const trimmed = rawDate.trim()

  const isoMatch = ISO_DATE_REGEX.exec(trimmed)
  if (isoMatch) {
    const year = Number(isoMatch[1])
    const month = Number(isoMatch[2])
    const day = Number(isoMatch[3])

    if (!isValidCalendarDate(year, month, day)) {
      return {
        original: rawDate,
        isoDate: null,
        format: 'invalid',
        isValid: false,
        error: `Non-existent calendar date "${rawDate}"`,
      }
    }

    return {
      original: rawDate,
      isoDate: `${year}-${padTwo(month)}-${padTwo(day)}`,
      format: 'iso',
      isValid: true,
    }
  }

  const dmyMatch = DMY_DATE_REGEX.exec(trimmed)
  if (dmyMatch) {
    const day = Number(dmyMatch[1])
    const month = Number(dmyMatch[2])
    const year = Number(dmyMatch[3])

    if (!isValidCalendarDate(year, month, day)) {
      return {
        original: rawDate,
        isoDate: null,
        format: 'invalid',
        isValid: false,
        error: `Non-existent calendar date "${rawDate}"`,
      }
    }

    return {
      original: rawDate,
      isoDate: `${year}-${padTwo(month)}-${padTwo(day)}`,
      format: 'dmy',
      isValid: true,
    }
  }

  return {
    original: rawDate,
    isoDate: null,
    format: 'invalid',
    isValid: false,
    error: `Unsupported date format "${rawDate}" (expected YYYY-MM-DD or DD/MM/YYYY)`,
  }
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * Formats an ISO `YYYY-MM-DD` date into a readable editorial date (e.g. `11 Jul 2016`).
 */
export function formatDisplayDate(isoDate: string | null, fallback = 'Unknown date'): string {
  if (!isoDate) return fallback
  const match = ISO_DATE_REGEX.exec(isoDate)
  if (!match) return isoDate
  const year = match[1]
  const monthIdx = Number(match[2]) - 1
  const day = Number(match[3])
  const monthName = MONTH_NAMES[monthIdx]
  if (!monthName) return isoDate
  return `${day} ${monthName} ${year}`
}
