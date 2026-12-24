import {
  type AnnualFinancialRecord,
  type FinancialAnalysisConfig,
  type FinancialAnalysisResult,
  type FinancialHighlightMetric,
  type FinancialHighlights,
  type NormalizedAccountsFiling,
  type ProcessedDatasetResult,
  type ProfitOutcome,
  type UnusualMovementFinding,
} from '../types/filing'
import { inrToLakhs } from '../utils/currencyUtils'

export const DEFAULT_FINANCIAL_ANALYSIS_CONFIG: FinancialAnalysisConfig = {
  sharpRevenueDeclineThresholdPct: -50,
  sharpRevenueIncreaseThresholdPct: 100,
  largeMarginChangeThresholdPts: 10,
}

const FY_PATTERN = /^(\d{4})-(\d{2})$/

function parseFinancialYearStart(fy: string): number | null {
  const match = FY_PATTERN.exec(fy.trim())
  return match ? Number(match[1]) : null
}

function formatFinancialYear(startYear: number): string {
  const endShort = String((startYear + 1) % 100).padStart(2, '0')
  return `${startYear}-${endShort}`
}

function getProfitOutcome(profitInr: number): ProfitOutcome {
  if (profitInr > 0) return 'profit'
  if (profitInr < 0) return 'loss'
  return 'breakeven'
}

/**
 * Builds a complete chronological list of financial year strings from the earliest
 * to the latest Accounts filing, filling in any missing intermediate years.
 */
function buildFinancialYearRange(accounts: NormalizedAccountsFiling[]): string[] {
  const parsedYears = accounts
    .map((a) => ({ fy: a.financialYear, start: parseFinancialYearStart(a.financialYear) }))
    .filter((entry): entry is { fy: string; start: number } => entry.start !== null)

  if (parsedYears.length === 0) {
    return accounts.map((a) => a.financialYear)
  }

  const minStart = Math.min(...parsedYears.map((y) => y.start))
  const maxStart = Math.max(...parsedYears.map((y) => y.start))
  const range: string[] = []

  for (let year = minStart; year <= maxStart; year += 1) {
    range.push(formatFinancialYear(year))
  }

  return range
}

function createMissingYearRecord(financialYear: string): AnnualFinancialRecord {
  return {
    financialYear,
    isMissing: true,
    revenueInr: null,
    profitInr: null,
    revenueLakhs: null,
    profitLakhs: null,
    comparisonFinancialYear: null,
    isConsecutiveComparison: false,
    previousRevenueInr: null,
    revenueChangeInr: null,
    revenueGrowthPct: null,
    profitOutcome: null,
    profitChangeInr: null,
    profitGrowthPct: null,
    profitGrowthNote: 'No accounts filing available for this financial year.',
    profitMarginPct: null,
    sourceFilingId: null,
    isRevised: false,
    supersededFilingIds: [],
  }
}

function calculateProfitComparison(
  currentProfitInr: number,
  previousAvailable: NormalizedAccountsFiling | null
): {
  profitChangeInr: number | null
  profitGrowthPct: number | null
  profitGrowthNote: string | null
} {
  if (!previousAvailable) {
    return {
      profitChangeInr: null,
      profitGrowthPct: null,
      profitGrowthNote: 'First available financial year; no prior period for comparison.',
    }
  }

  const profitChangeInr = currentProfitInr - previousAvailable.profitInr

  if (previousAvailable.profitInr < 0) {
    return {
      profitChangeInr,
      profitGrowthPct: null,
      profitGrowthNote: `Percentage change omitted because the prior available year (FY ${previousAvailable.financialYear}) recorded a loss.`,
    }
  }

  if (previousAvailable.profitInr === 0) {
    return {
      profitChangeInr,
      profitGrowthPct: null,
      profitGrowthNote: `Percentage change omitted because the prior available year (FY ${previousAvailable.financialYear}) had zero profit.`,
    }
  }

  if (currentProfitInr < 0) {
    return {
      profitChangeInr,
      profitGrowthPct: null,
      profitGrowthNote: `Company moved from profit in FY ${previousAvailable.financialYear} to a loss; percentage change omitted to avoid a misleading negative growth rate.`,
    }
  }

  return {
    profitChangeInr,
    profitGrowthPct: (profitChangeInr / previousAvailable.profitInr) * 100,
    profitGrowthNote: null,
  }
}

function buildHighlights(series: AnnualFinancialRecord[]): FinancialHighlights {
  const available = series.filter(
    (r): r is AnnualFinancialRecord & {
      revenueInr: number
      profitInr: number
      revenueLakhs: number
      profitLakhs: number
      sourceFilingId: string
    } => !r.isMissing && r.revenueInr !== null && r.profitInr !== null && r.sourceFilingId !== null
  )

  const missingAccountsYears = series.filter((r) => r.isMissing).map((r) => r.financialYear)

  if (available.length === 0) {
    return {
      totalYearsInRange: series.length,
      availableAccountsYears: 0,
      missingAccountsYears,
      profitableYearsCount: 0,
      lossMakingYearsCount: 0,
      highestRevenue: null,
      lowestRevenue: null,
      highestProfit: null,
      lowestProfit: null,
      latestAvailable: null,
    }
  }

  const toMetric = (
    record: (typeof available)[number],
    field: 'revenue' | 'profit'
  ): FinancialHighlightMetric => ({
    financialYear: record.financialYear,
    valueInr: field === 'revenue' ? record.revenueInr : record.profitInr,
    valueLakhs: field === 'revenue' ? record.revenueLakhs : record.profitLakhs,
    sourceFilingId: record.sourceFilingId,
  })

  let maxRev = available[0]
  let minRev = available[0]
  let maxProfit = available[0]
  let minProfit = available[0]

  for (const record of available) {
    if (record.revenueInr > maxRev.revenueInr) maxRev = record
    if (record.revenueInr < minRev.revenueInr) minRev = record
    if (record.profitInr > maxProfit.profitInr) maxProfit = record
    if (record.profitInr < minProfit.profitInr) minProfit = record
  }

  const latest = available[available.length - 1]

  return {
    totalYearsInRange: series.length,
    availableAccountsYears: available.length,
    missingAccountsYears,
    profitableYearsCount: available.filter((r) => r.profitInr > 0).length,
    lossMakingYearsCount: available.filter((r) => r.profitInr < 0).length,
    highestRevenue: toMetric(maxRev, 'revenue'),
    lowestRevenue: toMetric(minRev, 'revenue'),
    highestProfit: toMetric(maxProfit, 'profit'),
    lowestProfit: toMetric(minProfit, 'profit'),
    latestAvailable: {
      financialYear: latest.financialYear,
      revenueInr: latest.revenueInr,
      revenueLakhs: latest.revenueLakhs,
      profitInr: latest.profitInr,
      profitLakhs: latest.profitLakhs,
      profitMarginPct: latest.profitMarginPct,
      sourceFilingId: latest.sourceFilingId,
    },
  }
}

function detectUnusualMovements(
  series: AnnualFinancialRecord[],
  config: FinancialAnalysisConfig
): UnusualMovementFinding[] {
  const findings: UnusualMovementFinding[] = []
  const available = series.filter((r) => !r.isMissing && r.sourceFilingId !== null)

  for (let i = 1; i < available.length; i += 1) {
    const prev = available[i - 1]
    const curr = available[i]
    const sourceFilingIds = [prev.sourceFilingId!, curr.sourceFilingId!]

    if (
      curr.revenueGrowthPct !== null &&
      curr.revenueInr !== null &&
      prev.revenueInr !== null &&
      curr.revenueChangeInr !== null
    ) {
      if (curr.revenueGrowthPct <= config.sharpRevenueDeclineThresholdPct) {
        findings.push({
          id: `sharp-rev-decline-${curr.financialYear}`,
          type: 'sharp_revenue_decline',
          financialYear: curr.financialYear,
          comparisonFinancialYear: prev.financialYear,
          currentValueInr: curr.revenueInr,
          previousValueInr: prev.revenueInr,
          changeAbsolute: curr.revenueChangeInr,
          changePct: curr.revenueGrowthPct,
          explanation: `Revenue declined by ${Math.abs(curr.revenueGrowthPct).toFixed(2)}% from FY ${prev.financialYear} to FY ${curr.financialYear}.`,
          sourceFilingIds,
        })
      } else if (curr.revenueGrowthPct >= config.sharpRevenueIncreaseThresholdPct) {
        findings.push({
          id: `sharp-rev-increase-${curr.financialYear}`,
          type: 'sharp_revenue_increase',
          financialYear: curr.financialYear,
          comparisonFinancialYear: prev.financialYear,
          currentValueInr: curr.revenueInr,
          previousValueInr: prev.revenueInr,
          changeAbsolute: curr.revenueChangeInr,
          changePct: curr.revenueGrowthPct,
          explanation: `Revenue increased by ${curr.revenueGrowthPct.toFixed(2)}% from FY ${prev.financialYear} to FY ${curr.financialYear}.`,
          sourceFilingIds,
        })
      }
    }

    if (prev.profitInr !== null && curr.profitInr !== null) {
      const changeAbsolute = curr.profitInr - prev.profitInr
      if (prev.profitInr > 0 && curr.profitInr < 0) {
        findings.push({
          id: `profit-to-loss-${curr.financialYear}`,
          type: 'profit_to_loss',
          financialYear: curr.financialYear,
          comparisonFinancialYear: prev.financialYear,
          currentValueInr: curr.profitInr,
          previousValueInr: prev.profitInr,
          changeAbsolute,
          changePct: null,
          explanation: `Swung from a profit in FY ${prev.financialYear} to a net loss in FY ${curr.financialYear}.`,
          sourceFilingIds,
        })
      } else if (prev.profitInr < 0 && curr.profitInr > 0) {
        findings.push({
          id: `loss-to-profit-${curr.financialYear}`,
          type: 'loss_to_profit',
          financialYear: curr.financialYear,
          comparisonFinancialYear: prev.financialYear,
          currentValueInr: curr.profitInr,
          previousValueInr: prev.profitInr,
          changeAbsolute,
          changePct: null,
          explanation: `Recovered from a net loss in FY ${prev.financialYear} to a profit in FY ${curr.financialYear}.`,
          sourceFilingIds,
        })
      }
    }

    if (prev.profitMarginPct !== null && curr.profitMarginPct !== null) {
      const marginDeltaPts = curr.profitMarginPct - prev.profitMarginPct
      if (Math.abs(marginDeltaPts) >= config.largeMarginChangeThresholdPts) {
        findings.push({
          id: `large-margin-change-${curr.financialYear}`,
          type: 'large_margin_change',
          financialYear: curr.financialYear,
          comparisonFinancialYear: prev.financialYear,
          currentValueInr: curr.profitMarginPct,
          previousValueInr: prev.profitMarginPct,
          changeAbsolute: marginDeltaPts,
          changePct: null,
          explanation: `Profit margin shifted by ${marginDeltaPts >= 0 ? '+' : ''}${marginDeltaPts.toFixed(2)} percentage points (from ${prev.profitMarginPct.toFixed(2)}% in FY ${prev.financialYear} to ${curr.profitMarginPct.toFixed(2)}% in FY ${curr.financialYear}).`,
          sourceFilingIds,
        })
      }
    }
  }

  return findings
}

/**
 * Performs financial trend, margin, missing-year, and unusual-movement analysis
 * using the preferred Accounts filings produced by Phase 3 (`processFilingDataset`).
 */
export function analyzeFinancials(
  processedDataset: ProcessedDatasetResult,
  configOverrides: Partial<FinancialAnalysisConfig> = {}
): FinancialAnalysisResult {
  const config: FinancialAnalysisConfig = {
    ...DEFAULT_FINANCIAL_ANALYSIS_CONFIG,
    ...configOverrides,
  }

  const accounts = processedDataset.preferredAccountsFilings
  const accountsByFy = new Map<string, NormalizedAccountsFiling>(
    accounts.map((a) => [a.financialYear, a])
  )
  const supersededByFy = new Map<string, string[]>(
    processedDataset.revisedFilingPairs.map((pair) => [
      pair.financialYear,
      pair.superseded.map((s) => s.id),
    ])
  )

  const yearRange = buildFinancialYearRange(accounts)
  const annualSeries: AnnualFinancialRecord[] = []
  let previousAvailable: NormalizedAccountsFiling | null = null
  let sawMissingSinceLastAvailable = false

  for (const fy of yearRange) {
    const filing = accountsByFy.get(fy)
    if (!filing) {
      annualSeries.push(createMissingYearRecord(fy))
      sawMissingSinceLastAvailable = true
      continue
    }

    const previousRevenueInr = previousAvailable ? previousAvailable.revenueInr : null
    const revenueChangeInr =
      previousRevenueInr !== null ? filing.revenueInr - previousRevenueInr : null
    const revenueGrowthPct =
      previousRevenueInr !== null && previousRevenueInr !== 0 && revenueChangeInr !== null
        ? (revenueChangeInr / previousRevenueInr) * 100
        : null

    const { profitChangeInr, profitGrowthPct, profitGrowthNote } = calculateProfitComparison(
      filing.profitInr,
      previousAvailable
    )

    const profitMarginPct =
      filing.revenueInr !== 0 ? (filing.profitInr / filing.revenueInr) * 100 : null

    annualSeries.push({
      financialYear: fy,
      isMissing: false,
      revenueInr: filing.revenueInr,
      profitInr: filing.profitInr,
      revenueLakhs: inrToLakhs(filing.revenueInr),
      profitLakhs: inrToLakhs(filing.profitInr),
      comparisonFinancialYear: previousAvailable ? previousAvailable.financialYear : null,
      isConsecutiveComparison: previousAvailable !== null && !sawMissingSinceLastAvailable,
      previousRevenueInr,
      revenueChangeInr,
      revenueGrowthPct,
      profitOutcome: getProfitOutcome(filing.profitInr),
      profitChangeInr,
      profitGrowthPct,
      profitGrowthNote,
      profitMarginPct,
      sourceFilingId: filing.id,
      isRevised: filing.isRevised,
      supersededFilingIds: supersededByFy.get(fy) ?? [],
    })

    previousAvailable = filing
    sawMissingSinceLastAvailable = false
  }

  return {
    companyName: processedDataset.companyName,
    annualSeries,
    highlights: buildHighlights(annualSeries),
    unusualMovements: detectUnusualMovements(annualSeries, config),
    config,
  }
}
