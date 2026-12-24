import rawDefaultDataset from '../data/filings.json'
import {
  KNOWN_FILING_FORMS,
  RawDatasetEnvelopeSchema,
  RawKnownFilingSchema,
  RawUnknownFilingSchema,
  type InvalidFilingRecord,
  type ParsedDatasetResult,
  type ProcessingIssue,
  type UnknownFilingRecord,
} from '../types/filing'

const KNOWN_FORM_SET = new Set<string>(KNOWN_FILING_FORMS)

function extractFilingId(record: unknown): string | undefined {
  if (
    typeof record === 'object' &&
    record !== null &&
    'id' in record &&
    typeof (record as { id: unknown }).id === 'string'
  ) {
    const trimmed = (record as { id: string }).id.trim()
    return trimmed.length > 0 ? trimmed : undefined
  }
  return undefined
}

function extractFormName(record: unknown): string | undefined {
  if (
    typeof record === 'object' &&
    record !== null &&
    'form' in record &&
    typeof (record as { form: unknown }).form === 'string'
  ) {
    return (record as { form: string }).form.trim()
  }
  return undefined
}

function formatZodIssues(
  issues: Array<{ path: PropertyKey[]; message: string }>
): Array<{ fieldPath: string; message: string }> {
  return issues.map((issue) => ({
    fieldPath: issue.path.length > 0 ? issue.path.map(String).join('.') : '(root)',
    message: issue.message,
  }))
}

/**
 * Parses and validates a raw company filing JSON payload.
 * Classifies each record into valid known filings, unrecognized filing types,
 * or invalid records without discarding any original data.
 */
export function parseFilingDataset(rawInput: unknown = rawDefaultDataset): ParsedDatasetResult {
  const issues: ProcessingIssue[] = []
  const envelopeResult = RawDatasetEnvelopeSchema.safeParse(rawInput)

  if (!envelopeResult.success) {
    const formatted = formatZodIssues(envelopeResult.error.issues)
    for (const [idx, err] of formatted.entries()) {
      issues.push({
        id: `envelope-error-${idx}`,
        severity: 'error',
        category: 'invalid_dataset',
        fieldPath: err.fieldPath,
        message: `Dataset envelope error at ${err.fieldPath}: ${err.message}`,
      })
    }

    return {
      isEnvelopeValid: false,
      companyName: null,
      rawRecordCount: 0,
      validKnownRecords: [],
      unknownRecords: [],
      invalidRecords: [],
      issues,
    }
  }

  const { company, note, filings } = envelopeResult.data
  const validKnownRecords: ParsedDatasetResult['validKnownRecords'] = []
  const unknownRecords: UnknownFilingRecord[] = []
  const invalidRecords: InvalidFilingRecord[] = []

  if (filings.length === 0) {
    issues.push({
      id: 'empty-filings',
      severity: 'warning',
      category: 'invalid_dataset',
      message: 'Dataset contains an empty filings array.',
    })
  }

  filings.forEach((rawItem, rawIndex) => {
    const knownResult = RawKnownFilingSchema.safeParse(rawItem)
    if (knownResult.success) {
      validKnownRecords.push({ rawIndex, raw: knownResult.data })
      return
    }

    const filingId = extractFilingId(rawItem)
    const formName = extractFormName(rawItem)

    // Only treat as an unknown filing type if `form` is a non-empty string outside KNOWN_FILING_FORMS.
    if (formName && !KNOWN_FORM_SET.has(formName)) {
      const unknownResult = RawUnknownFilingSchema.safeParse(rawItem)
      if (unknownResult.success) {
        unknownRecords.push({ rawIndex, raw: unknownResult.data })
        issues.push({
          id: `unknown-form-${rawIndex}`,
          severity: 'warning',
          category: 'unknown_form',
          filingId,
          rawRecordIndex: rawIndex,
          fieldPath: 'form',
          message: `Unrecognized filing form "${formName}"${filingId ? ` on filing ${filingId}` : ''}. Record preserved without field normalization.`,
        })
        return
      }

      const errors = formatZodIssues(unknownResult.error.issues)
      invalidRecords.push({ rawIndex, raw: rawItem, filingId, errors })
      issues.push({
        id: `invalid-record-${rawIndex}`,
        severity: 'error',
        category: 'invalid_record',
        filingId,
        rawRecordIndex: rawIndex,
        fieldPath: errors[0]?.fieldPath,
        message: `Invalid record at index ${rawIndex}${filingId ? ` (${filingId})` : ''}: ${errors.map((e) => `${e.fieldPath}: ${e.message}`).join('; ')}`,
      })
      return
    }

    // Known form (or missing/invalid form) that failed RawKnownFilingSchema validation.
    const errors = formatZodIssues(knownResult.error.issues)
    invalidRecords.push({ rawIndex, raw: rawItem, filingId, errors })
    issues.push({
      id: `invalid-record-${rawIndex}`,
      severity: 'error',
      category: 'invalid_record',
      filingId,
      rawRecordIndex: rawIndex,
      fieldPath: errors[0]?.fieldPath,
      message: `Invalid record at index ${rawIndex}${filingId ? ` (${filingId})` : ''}: ${errors.map((e) => `${e.fieldPath}: ${e.message}`).join('; ')}`,
    })
  })

  return {
    isEnvelopeValid: true,
    companyName: company,
    datasetNote: note,
    rawRecordCount: filings.length,
    validKnownRecords,
    unknownRecords,
    invalidRecords,
    issues,
  }
}
