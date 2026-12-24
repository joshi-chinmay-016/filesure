import {
  type DuplicateGroup,
  type NormalizedAccountsFiling,
  type NormalizedFiling,
  type NormalizedKnownFiling,
  type NormalizedUnknownFiling,
  type ProcessedDatasetResult,
  type ProcessingIssue,
  type RawKnownFiling,
  type RawUnknownFiling,
  type RevisedFilingPair,
} from '../types/filing'
import { convertToInr } from '../utils/currencyUtils'
import { normalizeFilingDate } from '../utils/dateUtils'
import { parseFilingDataset } from './filingParser'

function isRevisionNote(note?: string): boolean {
  return typeof note === 'string' && /\brevised\b/i.test(note)
}

/**
 * Normalizes a single validated known filing record.
 * Preserves all original values and attaches normalized dates and INR amounts.
 */
export function normalizeKnownFilingRecord(
  raw: RawKnownFiling,
  rawIndex: number
): { normalized: NormalizedKnownFiling; issues: ProcessingIssue[] } {
  const issues: ProcessingIssue[] = []
  const dateResult = normalizeFilingDate(raw.filed)

  if (!dateResult.isValid) {
    issues.push({
      id: `invalid-date-${raw.id}-${rawIndex}`,
      severity: 'warning',
      category: 'invalid_date',
      filingId: raw.id,
      rawRecordIndex: rawIndex,
      fieldPath: 'filed',
      message: `Filing ${raw.id} has an invalid date "${raw.filed}": ${dateResult.error ?? 'Invalid date'}.`,
    })
  }

  const base = {
    id: raw.id,
    filedOriginal: raw.filed,
    filedIso: dateResult.isoDate,
    dateFormat: dateResult.format,
    financialYear: raw.financial_year ?? null,
    rawIndex,
  }

  switch (raw.form) {
    case 'Incorporation':
      return {
        normalized: {
          ...base,
          form: 'Incorporation',
          directors: raw.directors,
          capitalInr: raw.capital_inr,
          raw,
        },
        issues,
      }

    case 'Accounts':
      return {
        normalized: {
          ...base,
          form: 'Accounts',
          financialYear: raw.financial_year,
          unitOriginal: raw.unit,
          revenueOriginal: raw.revenue,
          profitOriginal: raw.profit,
          revenueInr: convertToInr(raw.revenue, raw.unit),
          profitInr: convertToInr(raw.profit, raw.unit),
          note: raw.note,
          isRevised: isRevisionNote(raw.note),
          raw,
        },
        issues,
      }

    case 'Annual return':
      return {
        normalized: {
          ...base,
          form: 'Annual return',
          financialYear: raw.financial_year,
          shareholders: raw.shareholders,
          raw,
        },
        issues,
      }

    case 'Share allotment':
      return {
        normalized: {
          ...base,
          form: 'Share allotment',
          shares: raw.shares,
          raisedInr: raw.raised_inr,
          raw,
        },
        issues,
      }

    case 'Loan registered':
    case 'Loan repaid':
      return {
        normalized: {
          ...base,
          form: raw.form,
          lender: raw.lender,
          amountInr: raw.amount_inr,
          raw,
        },
        issues,
      }

    case 'Director left':
    case 'Director joined':
      return {
        normalized: {
          ...base,
          form: raw.form,
          directorName: raw.name,
          raw,
        },
        issues,
      }
  }
}

/**
 * Normalizes only the common date metadata of an unrecognized filing record,
 * leaving unknown fields untouched.
 */
export function normalizeUnknownFilingRecord(
  raw: RawUnknownFiling,
  rawIndex: number
): { normalized: NormalizedUnknownFiling; issues: ProcessingIssue[] } {
  const issues: ProcessingIssue[] = []
  const dateResult = normalizeFilingDate(raw.filed)

  if (!dateResult.isValid) {
    issues.push({
      id: `invalid-date-${raw.id}-${rawIndex}`,
      severity: 'warning',
      category: 'invalid_date',
      filingId: raw.id,
      rawRecordIndex: rawIndex,
      fieldPath: 'filed',
      message: `Unknown filing ${raw.id} has an invalid date "${raw.filed}": ${dateResult.error ?? 'Invalid date'}.`,
    })
  }

  return {
    normalized: {
      id: raw.id,
      form: raw.form,
      filedOriginal: raw.filed,
      filedIso: dateResult.isoDate,
      dateFormat: dateResult.format,
      financialYear: raw.financial_year ?? null,
      rawIndex,
      isUnknownForm: true,
      raw,
    },
    issues,
  }
}

/**
 * Groups normalized records by filing ID to detect duplicates.
 * Preserves all raw records in `duplicateGroups` while returning deduplicated `uniqueFilings`.
 */
export function detectDuplicates(records: NormalizedFiling[]): {
  uniqueFilings: NormalizedFiling[]
  duplicateGroups: DuplicateGroup[]
  issues: ProcessingIssue[]
} {
  const groupedById = new Map<string, NormalizedFiling[]>()
  for (const record of records) {
    const existing = groupedById.get(record.id)
    if (existing) {
      existing.push(record)
    } else {
      groupedById.set(record.id, [record])
    }
  }

  const uniqueFilings: NormalizedFiling[] = []
  const duplicateGroups: DuplicateGroup[] = []
  const issues: ProcessingIssue[] = []

  for (const [filingId, group] of groupedById.entries()) {
    if (group.length === 1) {
      uniqueFilings.push(group[0])
      continue
    }

    // Prefer the record already using ISO date format as canonical; otherwise take the first record.
    const canonical = group.find((r) => r.dateFormat === 'iso') ?? group[0]
    const duplicates = group.filter((r) => r !== canonical)
    const rawDates = group.map((r) => `"${r.filedOriginal}"`).join(' and ')
    const resolvedDates = new Set(group.map((r) => r.filedIso).filter(Boolean))

    const reason =
      resolvedDates.size === 1
        ? `Filing ID ${filingId} appears ${group.length} times with identical content and date formats (${rawDates}) that resolve to ${canonical.filedIso}.`
        : `Filing ID ${filingId} appears ${group.length} times (${rawDates}).`

    uniqueFilings.push(canonical)
    duplicateGroups.push({
      filingId,
      canonicalRecord: canonical,
      duplicateRecords: duplicates,
      reason,
    })

    issues.push({
      id: `duplicate-${filingId}`,
      severity: 'warning',
      category: 'duplicate_filing',
      filingId,
      message: `${reason} Deduplicated to a single canonical record so it is not counted twice.`,
    })
  }

  return { uniqueFilings, duplicateGroups, issues }
}

/**
 * Selects one preferred `Accounts` filing per financial year using explicit revision notes.
 * Never treats original and revised versions as separate financial years, and never
 * auto-replaces records based solely on filing date without an explicit revision note.
 */
export function resolveRevisedAccounts(uniqueFilings: NormalizedFiling[]): {
  preferredAccountsFilings: NormalizedAccountsFiling[]
  revisedFilingPairs: RevisedFilingPair[]
  issues: ProcessingIssue[]
} {
  const accountsByFy = new Map<string, NormalizedAccountsFiling[]>()

  for (const filing of uniqueFilings) {
    if (filing.form === 'Accounts' && !('isUnknownForm' in filing)) {
      const list = accountsByFy.get(filing.financialYear)
      if (list) {
        list.push(filing)
      } else {
        accountsByFy.set(filing.financialYear, [filing])
      }
    }
  }

  const preferredAccountsFilings: NormalizedAccountsFiling[] = []
  const revisedFilingPairs: RevisedFilingPair[] = []
  const issues: ProcessingIssue[] = []

  const sortedYears = Array.from(accountsByFy.keys()).sort()

  for (const fy of sortedYears) {
    const filingsForYear = accountsByFy.get(fy)!
    if (filingsForYear.length === 1) {
      preferredAccountsFilings.push(filingsForYear[0])
      continue
    }

    const explicitRevised = filingsForYear.filter((f) => f.isRevised)

    if (explicitRevised.length >= 1) {
      const preferred = explicitRevised[explicitRevised.length - 1]
      const superseded = filingsForYear.filter((f) => f !== preferred)
      const supersededIds = superseded.map((s) => s.id).join(', ')
      const reason = `FY ${fy} has an explicit "${preferred.note ?? 'Revised'}" accounts filing (${preferred.id}), superseding original filing ${supersededIds}.`

      preferredAccountsFilings.push(preferred)
      revisedFilingPairs.push({
        financialYear: fy,
        preferred,
        superseded,
        reason,
      })

      issues.push({
        id: `revised-${fy}`,
        severity: 'info',
        category: 'revised_filing',
        filingId: preferred.id,
        message: `${reason} Both versions are preserved for inspection.`,
      })
    } else {
      // No explicit revision note: keep the first record and warn rather than guessing.
      const preferred = filingsForYear[0]
      const others = filingsForYear.slice(1)
      preferredAccountsFilings.push(preferred)
      issues.push({
        id: `multiple-accounts-${fy}`,
        severity: 'warning',
        category: 'revised_filing',
        filingId: preferred.id,
        message: `FY ${fy} has ${filingsForYear.length} Accounts filings (${filingsForYear.map((f) => f.id).join(', ')}) without an explicit revision note; retained ${preferred.id} and preserved ${others.map((o) => o.id).join(', ')}.`,
      })
    }
  }

  return { preferredAccountsFilings, revisedFilingPairs, issues }
}

/**
 * Central Phase 3 processing pipeline:
 * Raw JSON -> Validation -> Classification -> Date & Currency Normalization -> Deduplication -> Revision Resolution.
 */
export function processFilingDataset(rawInput?: unknown): ProcessedDatasetResult {
  const parsed = parseFilingDataset(rawInput)
  const issues: ProcessingIssue[] = [...parsed.issues]
  const normalizedFilings: NormalizedFiling[] = []

  for (const { rawIndex, raw } of parsed.validKnownRecords) {
    const { normalized, issues: recordIssues } = normalizeKnownFilingRecord(raw, rawIndex)
    normalizedFilings.push(normalized)
    issues.push(...recordIssues)
  }

  for (const { rawIndex, raw } of parsed.unknownRecords) {
    const { normalized, issues: recordIssues } = normalizeUnknownFilingRecord(raw, rawIndex)
    normalizedFilings.push(normalized)
    issues.push(...recordIssues)
  }

  // Keep normalized filings in their original dataset order
  normalizedFilings.sort((a, b) => a.rawIndex - b.rawIndex)

  const {
    uniqueFilings,
    duplicateGroups,
    issues: dupIssues,
  } = detectDuplicates(normalizedFilings)
  issues.push(...dupIssues)

  const {
    preferredAccountsFilings,
    revisedFilingPairs,
    issues: revIssues,
  } = resolveRevisedAccounts(uniqueFilings)
  issues.push(...revIssues)

  return {
    companyName: parsed.companyName,
    datasetNote: parsed.datasetNote,
    isEnvelopeValid: parsed.isEnvelopeValid,
    originalRecordCount: parsed.rawRecordCount,
    validKnownRecordCount: parsed.validKnownRecords.length,
    uniqueFilingCount: uniqueFilings.length,
    normalizedFilings,
    uniqueFilings,
    preferredAccountsFilings,
    duplicateGroups,
    revisedFilingPairs,
    unknownRecords: parsed.unknownRecords,
    invalidRecords: parsed.invalidRecords,
    issues,
  }
}
