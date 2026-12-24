import { z } from 'zod'

/**
 * Supported financial units in raw Accounts filings.
 */
export const FinancialUnitSchema = z.enum(['rupees', 'lakhs', 'crores'])
export type FinancialUnit = z.infer<typeof FinancialUnitSchema>

/**
 * Known filing form types present in the dataset.
 */
export const KNOWN_FILING_FORMS = [
  'Incorporation',
  'Accounts',
  'Annual return',
  'Share allotment',
  'Loan registered',
  'Loan repaid',
  'Director left',
  'Director joined',
] as const

export type KnownFilingForm = (typeof KNOWN_FILING_FORMS)[number]

/**
 * Common fields shared across every raw filing record.
 * `filed` is kept as a raw string because datasets may mix date formats (e.g., YYYY-MM-DD and DD/MM/YYYY).
 * `financial_year` is nullable because event-based filings (e.g., Incorporation, Loan) use `null`.
 */
const RawFilingBaseFields = {
  id: z.string().trim().min(1, 'Filing ID is required'),
  filed: z.string().trim().min(1, 'Filing date is required'),
  financial_year: z.string().trim().min(1).nullable().optional().default(null),
}

export const RawIncorporationFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Incorporation'),
    directors: z.array(z.string().trim().min(1)).min(1, 'At least one director is required'),
    capital_inr: z.number().nonnegative('Initial capital must be non-negative'),
  })
  .passthrough()

export const RawAccountsFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Accounts'),
    financial_year: z.string().trim().min(1, 'Financial year is required for Accounts filings'),
    unit: FinancialUnitSchema,
    revenue: z.number(),
    profit: z.number(),
    note: z.string().optional(),
  })
  .passthrough()

export const RawAnnualReturnFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Annual return'),
    financial_year: z.string().trim().min(1, 'Financial year is required for Annual return filings'),
    shareholders: z.number().int().nonnegative('Shareholder count must be a non-negative integer'),
  })
  .passthrough()

export const RawShareAllotmentFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Share allotment'),
    shares: z.number().int().positive('Allotted shares must be a positive integer'),
    raised_inr: z.number().nonnegative('Amount raised must be non-negative'),
  })
  .passthrough()

export const RawLoanRegisteredFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Loan registered'),
    lender: z.string().trim().min(1, 'Lender name is required'),
    amount_inr: z.number().positive('Loan amount must be positive'),
  })
  .passthrough()

export const RawLoanRepaidFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Loan repaid'),
    lender: z.string().trim().min(1, 'Lender name is required'),
    amount_inr: z.number().positive('Repaid amount must be positive'),
  })
  .passthrough()

export const RawDirectorLeftFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Director left'),
    name: z.string().trim().min(1, 'Director name is required'),
  })
  .passthrough()

export const RawDirectorJoinedFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.literal('Director joined'),
    name: z.string().trim().min(1, 'Director name is required'),
  })
  .passthrough()

/**
 * Discriminated union schema for all known filing types.
 * Uses `.passthrough()` on each branch so unexpected/extra fields are preserved rather than discarded.
 */
export const RawKnownFilingSchema = z.discriminatedUnion('form', [
  RawIncorporationFilingSchema,
  RawAccountsFilingSchema,
  RawAnnualReturnFilingSchema,
  RawShareAllotmentFilingSchema,
  RawLoanRegisteredFilingSchema,
  RawLoanRepaidFilingSchema,
  RawDirectorLeftFilingSchema,
  RawDirectorJoinedFilingSchema,
])

/**
 * Fallback schema for unrecognized filing types that still have valid base metadata.
 * Allows the application to preserve and flag unknown forms instead of silently dropping them.
 */
export const RawUnknownFilingSchema = z
  .object({
    ...RawFilingBaseFields,
    form: z.string().trim().min(1, 'Filing form type is required'),
  })
  .passthrough()

/**
 * Schema for any single raw filing record (known or unknown form).
 */
export const RawFilingSchema = z.union([RawKnownFilingSchema, RawUnknownFilingSchema])

/**
 * Schema for the top-level company filing dataset JSON.
 * Validates dataset metadata while keeping `filings` as an array of unknown items
 * so Phase 3's parser can inspect and report individual record-level errors without
 * failing the entire dataset on a single malformed entry.
 */
export const RawDatasetEnvelopeSchema = z
  .object({
    note: z.string().optional(),
    company: z.string().trim().min(1, 'Company name is required'),
    filings: z.array(z.unknown()),
  })
  .passthrough()

/**
 * Strict dataset schema where every filing must match `RawKnownFilingSchema`.
 */
export const StrictRawCompanyDatasetSchema = z
  .object({
    note: z.string().optional(),
    company: z.string().trim().min(1, 'Company name is required'),
    filings: z.array(RawKnownFilingSchema),
  })
  .passthrough()

// --- TypeScript Types ---

export type RawIncorporationFiling = z.infer<typeof RawIncorporationFilingSchema>
export type RawAccountsFiling = z.infer<typeof RawAccountsFilingSchema>
export type RawAnnualReturnFiling = z.infer<typeof RawAnnualReturnFilingSchema>
export type RawShareAllotmentFiling = z.infer<typeof RawShareAllotmentFilingSchema>
export type RawLoanRegisteredFiling = z.infer<typeof RawLoanRegisteredFilingSchema>
export type RawLoanRepaidFiling = z.infer<typeof RawLoanRepaidFilingSchema>
export type RawDirectorLeftFiling = z.infer<typeof RawDirectorLeftFilingSchema>
export type RawDirectorJoinedFiling = z.infer<typeof RawDirectorJoinedFilingSchema>

export type RawKnownFiling = z.infer<typeof RawKnownFilingSchema>
export type RawUnknownFiling = z.infer<typeof RawUnknownFilingSchema>
export type RawFiling = RawKnownFiling | RawUnknownFiling

export interface RawCompanyDataset {
  note?: string
  company: string
  filings: RawFiling[]
  [key: string]: unknown
}

// --- Processing & Validation Types ---

export type ProcessingIssueSeverity = 'info' | 'warning' | 'error'

export type ProcessingIssueCategory =
  | 'invalid_dataset'
  | 'invalid_record'
  | 'unknown_form'
  | 'invalid_date'
  | 'duplicate_filing'
  | 'revised_filing'

export interface ProcessingIssue {
  id: string
  severity: ProcessingIssueSeverity
  category: ProcessingIssueCategory
  message: string
  filingId?: string
  fieldPath?: string
  rawRecordIndex?: number
}

export interface InvalidFilingRecord {
  rawIndex: number
  raw: unknown
  filingId?: string
  errors: Array<{
    fieldPath: string
    message: string
  }>
}

export interface UnknownFilingRecord {
  rawIndex: number
  raw: RawUnknownFiling
}

export interface ParsedDatasetResult {
  isEnvelopeValid: boolean
  companyName: string | null
  datasetNote?: string
  rawRecordCount: number
  validKnownRecords: Array<{ rawIndex: number; raw: RawKnownFiling }>
  unknownRecords: UnknownFilingRecord[]
  invalidRecords: InvalidFilingRecord[]
  issues: ProcessingIssue[]
}

// --- Normalized Filing Types (distinct from Raw types) ---

export interface NormalizedFilingBase {
  id: string
  form: string
  filedOriginal: string
  filedIso: string | null
  dateFormat: 'iso' | 'dmy' | 'invalid'
  financialYear: string | null
  rawIndex: number
  raw: RawFiling
}

export interface NormalizedIncorporationFiling extends NormalizedFilingBase {
  form: 'Incorporation'
  directors: string[]
  capitalInr: number
  raw: RawIncorporationFiling
}

export interface NormalizedAccountsFiling extends NormalizedFilingBase {
  form: 'Accounts'
  financialYear: string
  unitOriginal: FinancialUnit
  revenueOriginal: number
  profitOriginal: number
  revenueInr: number
  profitInr: number
  note?: string
  isRevised: boolean
  raw: RawAccountsFiling
}

export interface NormalizedAnnualReturnFiling extends NormalizedFilingBase {
  form: 'Annual return'
  financialYear: string
  shareholders: number
  raw: RawAnnualReturnFiling
}

export interface NormalizedShareAllotmentFiling extends NormalizedFilingBase {
  form: 'Share allotment'
  shares: number
  raisedInr: number
  raw: RawShareAllotmentFiling
}

export interface NormalizedLoanFiling extends NormalizedFilingBase {
  form: 'Loan registered' | 'Loan repaid'
  lender: string
  amountInr: number
  raw: RawLoanRegisteredFiling | RawLoanRepaidFiling
}

export interface NormalizedDirectorChangeFiling extends NormalizedFilingBase {
  form: 'Director left' | 'Director joined'
  directorName: string
  raw: RawDirectorLeftFiling | RawDirectorJoinedFiling
}

export interface NormalizedUnknownFiling extends NormalizedFilingBase {
  isUnknownForm: true
  raw: RawUnknownFiling
}

export type NormalizedKnownFiling =
  | NormalizedIncorporationFiling
  | NormalizedAccountsFiling
  | NormalizedAnnualReturnFiling
  | NormalizedShareAllotmentFiling
  | NormalizedLoanFiling
  | NormalizedDirectorChangeFiling

export type NormalizedFiling = NormalizedKnownFiling | NormalizedUnknownFiling

export interface DuplicateGroup {
  filingId: string
  canonicalRecord: NormalizedFiling
  duplicateRecords: NormalizedFiling[]
  reason: string
}

export interface RevisedFilingPair {
  financialYear: string
  preferred: NormalizedAccountsFiling
  superseded: NormalizedAccountsFiling[]
  reason: string
}

export interface ProcessedDatasetResult {
  companyName: string | null
  datasetNote?: string
  isEnvelopeValid: boolean
  originalRecordCount: number
  validKnownRecordCount: number
  uniqueFilingCount: number
  normalizedFilings: NormalizedFiling[]
  uniqueFilings: NormalizedFiling[]
  preferredAccountsFilings: NormalizedAccountsFiling[]
  duplicateGroups: DuplicateGroup[]
  revisedFilingPairs: RevisedFilingPair[]
  unknownRecords: UnknownFilingRecord[]
  invalidRecords: InvalidFilingRecord[]
  issues: ProcessingIssue[]
}

// --- Financial Analysis Types (Phase 4) ---

export type ProfitOutcome = 'profit' | 'loss' | 'breakeven'

export interface AnnualFinancialRecord {
  financialYear: string
  isMissing: boolean
  revenueInr: number | null
  profitInr: number | null
  revenueLakhs: number | null
  profitLakhs: number | null
  comparisonFinancialYear: string | null
  isConsecutiveComparison: boolean
  previousRevenueInr: number | null
  revenueChangeInr: number | null
  revenueGrowthPct: number | null
  profitOutcome: ProfitOutcome | null
  profitChangeInr: number | null
  profitGrowthPct: number | null
  profitGrowthNote: string | null
  profitMarginPct: number | null
  sourceFilingId: string | null
  isRevised: boolean
  supersededFilingIds: string[]
}

export interface FinancialHighlightMetric {
  financialYear: string
  valueInr: number
  valueLakhs: number
  sourceFilingId: string
}

export interface FinancialHighlights {
  totalYearsInRange: number
  availableAccountsYears: number
  missingAccountsYears: string[]
  profitableYearsCount: number
  lossMakingYearsCount: number
  highestRevenue: FinancialHighlightMetric | null
  lowestRevenue: FinancialHighlightMetric | null
  highestProfit: FinancialHighlightMetric | null
  lowestProfit: FinancialHighlightMetric | null
  latestAvailable: {
    financialYear: string
    revenueInr: number
    revenueLakhs: number
    profitInr: number
    profitLakhs: number
    profitMarginPct: number | null
    sourceFilingId: string
  } | null
}

export type UnusualMovementType =
  | 'sharp_revenue_decline'
  | 'sharp_revenue_increase'
  | 'profit_to_loss'
  | 'loss_to_profit'
  | 'large_margin_change'

export interface UnusualMovementFinding {
  id: string
  type: UnusualMovementType
  financialYear: string
  comparisonFinancialYear: string
  currentValueInr: number
  previousValueInr: number
  changeAbsolute: number
  changePct: number | null
  explanation: string
  sourceFilingIds: string[]
}

export interface FinancialAnalysisConfig {
  sharpRevenueDeclineThresholdPct: number
  sharpRevenueIncreaseThresholdPct: number
  largeMarginChangeThresholdPts: number
}

export interface FinancialAnalysisResult {
  companyName: string | null
  annualSeries: AnnualFinancialRecord[]
  highlights: FinancialHighlights
  unusualMovements: UnusualMovementFinding[]
  config: FinancialAnalysisConfig
}
