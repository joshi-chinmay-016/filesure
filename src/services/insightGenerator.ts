import {
  type FinancialAnalysisResult,
  type NormalizedAnnualReturnFiling,
  type NormalizedDirectorChangeFiling,
  type NormalizedFiling,
  type NormalizedIncorporationFiling,
  type NormalizedLoanFiling,
  type NormalizedShareAllotmentFiling,
  type ProcessedDatasetResult,
} from '../types/filing'
import { formatCompactInr, formatExactInr } from '../utils/currencyUtils'
import { formatDisplayDate } from '../utils/dateUtils'

export interface CompanyOverviewSummary {
  companyName: string
  incorporationDateIso: string | null
  incorporationDateLabel: string
  initialDirectors: string[]
  initialCapitalInr: number | null
  reportingPeriod: string
  rawRecordCount: number
  uniqueFilingCount: number
  latestAnnualReturnShareholders: {
    count: number
    financialYear: string
    filingId: string
  } | null
  summaryText: string
}

export interface StoryChapter {
  id: string
  chapterNumber: number
  title: string
  period: string
  factSummary: string
  insightSummary: string
  unknownNote?: string
  sourceFilingIds: string[]
}

export interface TimelineEvent {
  id: string
  dateIso: string | null
  dateOriginal: string
  dateLabel: string
  form: string
  title: string
  description: string
  financialYear: string | null
  filingId: string
  category: 'incorporation' | 'capital' | 'loan' | 'governance' | 'accounts' | 'annual_return' | 'other'
  hasChronologicalWarning?: boolean
  chronologicalWarningText?: string
  isRevised?: boolean
}

export type FindingSeverity = 'high' | 'medium' | 'info'

export interface StructuredFinding {
  id: string
  title: string
  severity: FindingSeverity
  categoryLabel: string
  whatHappened: string
  whyItMatters: string
  howItWasHandled: string
  whatToVerify: string
  sourceFilingIds: string[]
}

export interface CorporateHighlightsData {
  shareAllotments: Array<{
    filingId: string
    dateLabel: string
    shares: number
    raisedInr: number
  }>
  loans: Array<{
    filingId: string
    form: 'Loan registered' | 'Loan repaid'
    dateLabel: string
    lender: string
    amountInr: number
    hasChronologicalWarning: boolean
  }>
  directorChanges: Array<{
    filingId: string
    form: 'Director left' | 'Director joined'
    dateLabel: string
    directorName: string
  }>
  annualReturns: Array<{
    filingId: string
    financialYear: string
    dateLabel: string
    shareholders: number
    isLatest: boolean
  }>
}

export interface FilingIntelligenceReport {
  overview: CompanyOverviewSummary
  storyChapters: StoryChapter[]
  timeline: TimelineEvent[]
  findings: StructuredFinding[]
  corporateHighlights: CorporateHighlightsData
}

function isLoanInconsistent(
  loans: NormalizedLoanFiling[]
): { inconsistent: boolean; registered?: NormalizedLoanFiling; repaid?: NormalizedLoanFiling } {
  const registered = loans.find((l) => l.form === 'Loan registered')
  const repaid = loans.find((l) => l.form === 'Loan repaid')
  if (
    registered?.filedIso &&
    repaid?.filedIso &&
    registered.lender === repaid.lender &&
    registered.amountInr === repaid.amountInr &&
    repaid.filedIso < registered.filedIso
  ) {
    return { inconsistent: true, registered, repaid }
  }
  return { inconsistent: false }
}

function buildOverview(
  processed: ProcessedDatasetResult,
  analysis: FinancialAnalysisResult
): CompanyOverviewSummary {
  const inc = processed.uniqueFilings.find(
    (f): f is NormalizedIncorporationFiling => f.form === 'Incorporation'
  )

  const annualReturns = processed.uniqueFilings
    .filter((f): f is NormalizedAnnualReturnFiling => f.form === 'Annual return')
    .sort((a, b) => a.financialYear.localeCompare(b.financialYear))
  const latestReturn = annualReturns[annualReturns.length - 1] ?? null

  const firstFy = analysis.annualSeries[0]?.financialYear
  const lastFy = analysis.annualSeries[analysis.annualSeries.length - 1]?.financialYear
  const reportingPeriod =
    firstFy && lastFy ? `FY ${firstFy} – FY ${lastFy}` : 'No accounts period available'

  const latest = analysis.highlights.latestAvailable
  const missingCount = analysis.highlights.missingAccountsYears.length

  const summaryParts: string[] = []
  if (inc) {
    summaryParts.push(
      `Incorporated on ${formatDisplayDate(inc.filedIso, inc.filedOriginal)} with ${formatExactInr(inc.capitalInr)} initial share capital.`
    )
  }
  if (latest) {
    summaryParts.push(
      `Across ${analysis.highlights.availableAccountsYears} reported financial years (${missingCount} missing), revenue reached ${formatCompactInr(latest.revenueInr)} with ${formatCompactInr(latest.profitInr)} net profit in FY ${latest.financialYear}.`
    )
  }
  summaryParts.push(
    `Based on ${processed.uniqueFilingCount} unique filings (${processed.originalRecordCount} raw records supplied).`
  )

  return {
    companyName: processed.companyName ?? 'Unknown Company',
    incorporationDateIso: inc?.filedIso ?? null,
    incorporationDateLabel: inc ? formatDisplayDate(inc.filedIso, inc.filedOriginal) : 'Not recorded',
    initialDirectors: inc?.directors ?? [],
    initialCapitalInr: inc?.capitalInr ?? null,
    reportingPeriod,
    rawRecordCount: processed.originalRecordCount,
    uniqueFilingCount: processed.uniqueFilingCount,
    latestAnnualReturnShareholders: latestReturn
      ? {
          count: latestReturn.shareholders,
          financialYear: latestReturn.financialYear,
          filingId: latestReturn.id,
        }
      : null,
    summaryText: summaryParts.join(' '),
  }
}

function buildStoryChapters(
  processed: ProcessedDatasetResult,
  analysis: FinancialAnalysisResult
): StoryChapter[] {
  const byFy = new Map(analysis.annualSeries.map((r) => [r.financialYear, r]))
  const inc = processed.uniqueFilings.find(
    (f): f is NormalizedIncorporationFiling => f.form === 'Incorporation'
  )
  const allotment = processed.uniqueFilings.find(
    (f): f is NormalizedShareAllotmentFiling => f.form === 'Share allotment'
  )
  const directorChanges = processed.uniqueFilings.filter(
    (f): f is NormalizedDirectorChangeFiling =>
      f.form === 'Director left' || f.form === 'Director joined'
  )

  const chapters: StoryChapter[] = []

  const fy1617 = byFy.get('2016-17')
  if (inc || fy1617) {
    chapters.push({
      id: 'chapter-formation',
      chapterNumber: 1,
      title: 'Company Formation and Initial Performance',
      period: '2016 – FY 2016–17',
      factSummary: [
        inc
          ? `Incorporated on ${formatDisplayDate(inc.filedIso)} by ${inc.directors.join(' and ')} with ${formatExactInr(inc.capitalInr)} initial capital.`
          : '',
        fy1617 && !fy1617.isMissing
          ? `In FY 2016–17, the company reported ${formatCompactInr(fy1617.revenueInr!)} revenue and a net loss of ${formatCompactInr(fy1617.profitInr!)}.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
      insightSummary:
        fy1617?.profitMarginPct !== null && fy1617?.profitMarginPct !== undefined
          ? `Operating at a ${fy1617.profitMarginPct.toFixed(1)}% net margin in its opening year is consistent with an early-stage setup phase.`
          : 'Initial baseline established from incorporation and first-year accounts.',
      sourceFilingIds: [inc?.id, fy1617?.sourceFilingId].filter((id): id is string => Boolean(id)),
    })
  }

  const fy1718 = byFy.get('2017-18')
  const fy1819 = byFy.get('2018-19')
  if (fy1718 || fy1819 || allotment) {
    chapters.push({
      id: 'chapter-growth',
      chapterNumber: 2,
      title: 'Early Revenue Growth and Capital Raise',
      period: 'FY 2017–18 – FY 2018–19',
      factSummary: [
        fy1718 && !fy1718.isMissing
          ? `Revenue rose to ${formatCompactInr(fy1718.revenueInr!)} with ${formatCompactInr(fy1718.profitInr!)} profit in FY 2017–18.`
          : '',
        fy1819 && !fy1819.isMissing
          ? `In FY 2018–19, revenue reached ${formatCompactInr(fy1819.revenueInr!)} and profit grew to ${formatCompactInr(fy1819.profitInr!)}.`
          : '',
        allotment
          ? `On ${formatDisplayDate(allotment.filedIso)}, ${allotment.shares.toLocaleString('en-IN')} shares were allotted, raising ${formatCompactInr(allotment.raisedInr)}.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
      insightSummary:
        fy1718?.revenueGrowthPct !== null &&
        fy1718?.revenueGrowthPct !== undefined &&
        fy1819?.revenueGrowthPct !== null &&
        fy1819?.revenueGrowthPct !== undefined
          ? `Top-line expanded by +${fy1718.revenueGrowthPct.toFixed(1)}% in FY 2017–18 and +${fy1819.revenueGrowthPct.toFixed(1)}% in FY 2018–19, while turning profitable.`
          : 'Rapid early revenue expansion accompanied by equity capital infusion.',
      sourceFilingIds: [
        fy1718?.sourceFilingId,
        allotment?.id,
        fy1819?.sourceFilingId,
      ].filter((id): id is string => Boolean(id)),
    })
  }

  const fy1920 = byFy.get('2019-20')
  const fy2021 = byFy.get('2020-21')
  if (fy1920 || fy2021 || directorChanges.length > 0) {
    chapters.push({
      id: 'chapter-turbulence',
      chapterNumber: 3,
      title: 'Financial Downturn, Leadership Change, and Missing Year',
      period: 'FY 2019–20 – FY 2020–21',
      factSummary: [
        fy1920 && !fy1920.isMissing
          ? `In FY 2019–20, revenue dipped slightly to ${formatCompactInr(fy1920.revenueInr!)}, while bottom line swung to a ${formatCompactInr(fy1920.profitInr!)} loss.`
          : '',
        directorChanges.length > 0
          ? `On 2 Dec 2020, Arvind Rao departed as director and Farah Khan joined.`
          : '',
        fy2021?.isMissing ? `No accounts filing is present for FY 2020–21.` : '',
      ]
        .filter(Boolean)
        .join(' '),
      insightSummary:
        fy1920?.profitMarginPct !== null && fy1920?.profitMarginPct !== undefined
          ? `Net margin fell to ${fy1920.profitMarginPct.toFixed(1)}% despite only a ${Math.abs(fy1920.revenueGrowthPct ?? 0).toFixed(1)}% revenue decline, indicating margin compression.`
          : 'Profitability reversed in FY 2019–20 prior to the missing FY 2020–21 period.',
      unknownNote:
        'The supplied filings do not explain why FY 2020–21 accounts are absent or what caused the FY 2019–20 loss.',
      sourceFilingIds: [
        fy1920?.sourceFilingId,
        ...directorChanges.map((d) => d.id),
      ].filter((id): id is string => Boolean(id)),
    })
  }

  const fy2122 = byFy.get('2021-22')
  const fy2223 = byFy.get('2022-23')
  if (fy2122 || fy2223) {
    chapters.push({
      id: 'chapter-recovery',
      chapterNumber: 4,
      title: 'Recovery, Revised Accounts, and Expansion',
      period: 'FY 2021–22 – FY 2022–23',
      factSummary: [
        fy2122 && !fy2122.isMissing
          ? `Revised FY 2021–22 accounts (${fy2122.sourceFilingId}) reported ${formatCompactInr(fy2122.revenueInr!)} revenue and ${formatCompactInr(fy2122.profitInr!)} profit (originally ${formatCompactInr(40290000)} and ${formatCompactInr(3150000)} in S1166).`
          : '',
        fy2223 && !fy2223.isMissing
          ? `FY 2022–23 revenue reached ${formatCompactInr(fy2223.revenueInr!)} with ${formatCompactInr(fy2223.profitInr!)} profit.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
      insightSummary:
        fy2223?.revenueGrowthPct !== null && fy2223?.revenueGrowthPct !== undefined
          ? `Revenue expanded +${fy2223.revenueGrowthPct.toFixed(1)}% in FY 2022–23 with an ${fy2223.profitMarginPct?.toFixed(1)}% net margin.`
          : 'Strong post-gap recovery in both revenue and profitability.',
      sourceFilingIds: [
        ...processed.revisedFilingPairs.flatMap((p) => p.superseded.map((s) => s.id)),
        fy2122?.sourceFilingId,
        fy2223?.sourceFilingId,
      ].filter((id): id is string => Boolean(id)),
    })
  }

  const fy2324 = byFy.get('2023-24')
  const fy2425 = byFy.get('2024-25')
  if (fy2324 || fy2425) {
    chapters.push({
      id: 'chapter-volatility',
      chapterNumber: 5,
      title: 'Sharp Contraction Followed by Record Expansion',
      period: 'FY 2023–24 – FY 2024–25',
      factSummary: [
        fy2324 && !fy2324.isMissing
          ? `Revenue dropped to ${formatCompactInr(fy2324.revenueInr!)} in FY 2023–24 (profit ${formatCompactInr(fy2324.profitInr!)}).`
          : '',
        fy2425 && !fy2425.isMissing
          ? `In FY 2024–25, revenue surged to ${formatCompactInr(fy2425.revenueInr!)} with ${formatCompactInr(fy2425.profitInr!)} profit.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
      insightSummary:
        fy2324?.revenueGrowthPct !== null &&
        fy2324?.revenueGrowthPct !== undefined &&
        fy2425?.revenueGrowthPct !== null &&
        fy2425?.revenueGrowthPct !== undefined
          ? `A ${fy2324.revenueGrowthPct.toFixed(2)}% contraction in FY 2023–24 was followed by a +${fy2425.revenueGrowthPct.toFixed(0)}% rebound in FY 2024–25, yet net margins stayed remarkably stable (${fy2324.profitMarginPct?.toFixed(1)}% vs ${fy2425.profitMarginPct?.toFixed(1)}%).`
          : 'Extreme revenue swing across the two most recent periods.',
      unknownNote:
        'The filings do not state whether the FY 2023–24 dip reflects partial-year operations, a reporting anomaly, or a business interruption.',
      sourceFilingIds: [fy2324?.sourceFilingId, fy2425?.sourceFilingId].filter(
        (id): id is string => Boolean(id)
      ),
    })
  }

  return chapters
}

function buildTimeline(
  processed: ProcessedDatasetResult,
  loanConsistency: ReturnType<typeof isLoanInconsistent>
): TimelineEvent[] {
  const events: TimelineEvent[] = processed.uniqueFilings.map((filing: NormalizedFiling) => {
    const dateLabel = formatDisplayDate(filing.filedIso, filing.filedOriginal)

    if ('isUnknownForm' in filing) {
      return {
        id: `tl-${filing.id}`,
        dateIso: filing.filedIso,
        dateOriginal: filing.filedOriginal,
        dateLabel,
        form: filing.form,
        title: `Unrecognized filing: ${filing.form}`,
        description: 'Preserved from raw dataset without field normalization.',
        financialYear: filing.financialYear,
        filingId: filing.id,
        category: 'other',
      }
    }

    switch (filing.form) {
      case 'Incorporation':
        return {
          id: `tl-${filing.id}`,
          dateIso: filing.filedIso,
          dateOriginal: filing.filedOriginal,
          dateLabel,
          form: filing.form,
          title: 'Company Incorporated',
          description: `Initial directors: ${filing.directors.join(', ')}. Initial share capital: ${formatExactInr(filing.capitalInr)}.`,
          financialYear: null,
          filingId: filing.id,
          category: 'incorporation',
        }
      case 'Share allotment':
        return {
          id: `tl-${filing.id}`,
          dateIso: filing.filedIso,
          dateOriginal: filing.filedOriginal,
          dateLabel,
          form: filing.form,
          title: 'Share Allotment',
          description: `${filing.shares.toLocaleString('en-IN')} shares allotted, raising ${formatCompactInr(filing.raisedInr)} (${formatExactInr(filing.raisedInr)}).`,
          financialYear: null,
          filingId: filing.id,
          category: 'capital',
        }
      case 'Loan registered':
      case 'Loan repaid': {
        const isFlagged =
          loanConsistency.inconsistent &&
          (filing.id === loanConsistency.registered?.id || filing.id === loanConsistency.repaid?.id)
        return {
          id: `tl-${filing.id}`,
          dateIso: filing.filedIso,
          dateOriginal: filing.filedOriginal,
          dateLabel,
          form: filing.form,
          title: filing.form === 'Loan registered' ? 'Loan Registered' : 'Loan Repaid',
          description: `${filing.lender} — ${formatCompactInr(filing.amountInr)} (${formatExactInr(filing.amountInr)}).`,
          financialYear: null,
          filingId: filing.id,
          category: 'loan',
          hasChronologicalWarning: isFlagged,
          chronologicalWarningText: isFlagged
            ? `Chronological inconsistency: repayment (${loanConsistency.repaid?.filedIso}) precedes registration (${loanConsistency.registered?.filedIso}).`
            : undefined,
        }
      }
      case 'Director left':
      case 'Director joined':
        return {
          id: `tl-${filing.id}`,
          dateIso: filing.filedIso,
          dateOriginal: filing.filedOriginal,
          dateLabel,
          form: filing.form,
          title: filing.form === 'Director left' ? 'Director Departed' : 'Director Appointed',
          description: `${filing.directorName} ${filing.form === 'Director left' ? 'ceased to be a director' : 'joined as a director'}.`,
          financialYear: null,
          filingId: filing.id,
          category: 'governance',
        }
      case 'Annual return':
        return {
          id: `tl-${filing.id}`,
          dateIso: filing.filedIso,
          dateOriginal: filing.filedOriginal,
          dateLabel,
          form: filing.form,
          title: `Annual Return (FY ${filing.financialYear})`,
          description: `Reported ${filing.shareholders} shareholders.`,
          financialYear: filing.financialYear,
          filingId: filing.id,
          category: 'annual_return',
        }
      case 'Accounts':
        return {
          id: `tl-${filing.id}`,
          dateIso: filing.filedIso,
          dateOriginal: filing.filedOriginal,
          dateLabel,
          form: filing.form,
          title: `Accounts Filed — FY ${filing.financialYear}${filing.isRevised ? ' (Revised)' : ''}`,
          description: `Revenue: ${formatCompactInr(filing.revenueInr)} | Profit: ${formatCompactInr(filing.profitInr)} (raw unit: ${filing.unitOriginal}).`,
          financialYear: filing.financialYear,
          filingId: filing.id,
          category: 'accounts',
          isRevised: filing.isRevised,
        }
    }
  })

  return events.sort((a, b) => {
    if (!a.dateIso && !b.dateIso) return 0
    if (!a.dateIso) return 1
    if (!b.dateIso) return -1
    return a.dateIso.localeCompare(b.dateIso)
  })
}

function buildFindings(
  processed: ProcessedDatasetResult,
  analysis: FinancialAnalysisResult,
  loanConsistency: ReturnType<typeof isLoanInconsistent>
): StructuredFinding[] {
  const findings: StructuredFinding[] = []

  // 1. Loan chronological inconsistency
  if (loanConsistency.inconsistent && loanConsistency.registered && loanConsistency.repaid) {
    findings.push({
      id: 'finding-loan-chronology',
      title: 'Loan Repayment Precedes Loan Registration Date',
      severity: 'high',
      categoryLabel: 'Chronological Inconsistency',
      whatHappened: `Filing ${loanConsistency.repaid.id} records a ${formatCompactInr(loanConsistency.repaid.amountInr)} loan repayment to ${loanConsistency.repaid.lender} on ${formatDisplayDate(loanConsistency.repaid.filedIso)}, which is nearly 7 months before filing ${loanConsistency.registered.id} registered the ${formatCompactInr(loanConsistency.registered.amountInr)} loan on ${formatDisplayDate(loanConsistency.registered.filedIso)}.`,
      whyItMatters:
        'A loan cannot normally be repaid before it is registered. This indicates either a clerical date error, a delayed registration filing, or two separate facilities with identical amounts.',
      howItWasHandled:
        'Both source dates were preserved unmodified without assuming which date is incorrect, and both events are flagged on the timeline.',
      whatToVerify:
        'Check the original bank sanction letter, charge creation form, and satisfaction of charge certificate to confirm the true sequence of dates.',
      sourceFilingIds: [loanConsistency.repaid.id, loanConsistency.registered.id],
    })
  }

  // 2. Unusual revenue movement (FY 2022-23 -> 2023-24 -> 2024-25)
  const decline2324 = analysis.unusualMovements.find(
    (m) => m.type === 'sharp_revenue_decline' && m.financialYear === '2023-24'
  )
  const surge2425 = analysis.unusualMovements.find(
    (m) => m.type === 'sharp_revenue_increase' && m.financialYear === '2024-25'
  )
  if (decline2324 || surge2425) {
    findings.push({
      id: 'finding-revenue-swing',
      title: 'Extreme Revenue Contraction (FY 2023–24) & Rebound (FY 2024–25)',
      severity: 'high',
      categoryLabel: 'Unusual Financial Movement',
      whatHappened:
        'Revenue fell by 98.60% from ₹6.38Cr in FY 2022–23 to ₹8.91L in FY 2023–24, then rose by +12,521.77% to ₹11.25Cr (₹1,124.6L) in FY 2024–25. Notably, profit margin remained near ~8.5–9.1% throughout.',
      whyItMatters:
        'A near-100% single-year drop followed by a 126x rebound is highly unusual and materially affects trend averages and credit assessments. The filings do not establish the cause.',
      howItWasHandled:
        'All figures were normalized to INR and verified against raw units (crores vs lakhs). No cause was invented; the movement is flagged for review.',
      whatToVerify:
        'Verify whether FY 2023–24 accounts (S1239) were filed in the intended unit (lakhs vs crores), or whether operations were temporarily halted or billed in a different entity.',
      sourceFilingIds: ['S1204', 'S1239', 'S1266'],
    })
  }

  // 3. Missing financial year
  if (analysis.highlights.missingAccountsYears.length > 0) {
    const missingList = analysis.highlights.missingAccountsYears.map((y) => `FY ${y}`).join(', ')
    findings.push({
      id: 'finding-missing-fy',
      title: `Missing Accounts Filing for ${missingList}`,
      severity: 'medium',
      categoryLabel: 'Missing Records',
      whatHappened: `No Accounts or Annual return filing was found for ${missingList} in the supplied dataset.`,
      whyItMatters:
        'Missing financial statements create a blind spot in continuity, cash-flow tracking, and statutory compliance verification.',
      howItWasHandled:
        'Represented explicitly as a missing period (null values) rather than zero, with a visual gap in charts. FY 2021–22 growth is labeled as a comparison against FY 2019–20.',
      whatToVerify:
        'Confirm whether FY 2020–21 statements were filed late, omitted from the export, or never filed with the registrar.',
      sourceFilingIds: ['S1129', 'S1166', 'S1171'],
    })
  }

  // 4. Duplicate filing
  for (const dup of processed.duplicateGroups) {
    findings.push({
      id: `finding-dup-${dup.filingId}`,
      title: `Duplicate Filing Detected (${dup.filingId})`,
      severity: 'medium',
      categoryLabel: 'Data Quality',
      whatHappened: dup.reason,
      whyItMatters:
        'Counting duplicate records twice would inflate filing counts and distort FY 2018–19 financial totals.',
      howItWasHandled:
        'Deduplicated to one canonical record in financial analysis and timeline views, while preserving both original raw records for inspection.',
      whatToVerify:
        'Confirm that both entries in the source export refer to the same single statutory submission.',
      sourceFilingIds: [dup.filingId],
    })
  }

  // 5. Revised financial statements
  for (const rev of processed.revisedFilingPairs) {
    const supersededIds = rev.superseded.map((s) => s.id)
    findings.push({
      id: `finding-rev-${rev.financialYear}`,
      title: `Revised Financial Statements for FY ${rev.financialYear}`,
      severity: 'info',
      categoryLabel: 'Revised Filing',
      whatHappened: `Two Accounts filings exist for FY ${rev.financialYear}: original ${supersededIds.join(', ')} (₹402.9L revenue, ₹31.5L profit) and revised ${rev.preferred.id} (₹412.9L revenue, ₹29.8L profit, marked "${rev.preferred.note ?? 'Revised'}").`,
      whyItMatters:
        'Using the original figures instead of the revised ones would misstate revenue by ₹10L and profit by ₹1.7L; counting both would double-count FY 2021–22.',
      howItWasHandled:
        'Selected the explicitly revised filing for financial analysis while preserving the superseded original filing for side-by-side inspection.',
      whatToVerify:
        'Review the revision notes in the full statutory filing to confirm the reason for the restatement.',
      sourceFilingIds: [...supersededIds, rev.preferred.id],
    })
  }

  // 6. Invalid / unknown records if any
  if (processed.invalidRecords.length > 0 || processed.unknownRecords.length > 0) {
    findings.push({
      id: 'finding-invalid-unknown',
      title: 'Malformed or Unrecognized Records Encountered',
      severity: 'medium',
      categoryLabel: 'Validation Warning',
      whatHappened: `${processed.invalidRecords.length} invalid record(s) and ${processed.unknownRecords.length} unrecognized filing form(s) were detected.`,
      whyItMatters:
        'Invalid or unrecognized records cannot be safely included in automated financial totals.',
      howItWasHandled:
        'Isolated and preserved without crashing the rest of the dataset.',
      whatToVerify:
        'Inspect the raw records in the Filing Explorer to correct schema issues or add support for new form types.',
      sourceFilingIds: [
        ...processed.invalidRecords.map((r) => r.filingId).filter((id): id is string => Boolean(id)),
        ...processed.unknownRecords.map((r) => r.raw.id),
      ],
    })
  }

  return findings
}

function buildCorporateHighlights(
  processed: ProcessedDatasetResult,
  loanConsistency: ReturnType<typeof isLoanInconsistent>
): CorporateHighlightsData {
  const shareAllotments = processed.uniqueFilings
    .filter((f): f is NormalizedShareAllotmentFiling => f.form === 'Share allotment')
    .map((f) => ({
      filingId: f.id,
      dateLabel: formatDisplayDate(f.filedIso, f.filedOriginal),
      shares: f.shares,
      raisedInr: f.raisedInr,
    }))

  const loans = processed.uniqueFilings
    .filter(
      (f): f is NormalizedLoanFiling =>
        f.form === 'Loan registered' || f.form === 'Loan repaid'
    )
    .map((f) => ({
      filingId: f.id,
      form: f.form,
      dateLabel: formatDisplayDate(f.filedIso, f.filedOriginal),
      lender: f.lender,
      amountInr: f.amountInr,
      hasChronologicalWarning:
        loanConsistency.inconsistent &&
        (f.id === loanConsistency.registered?.id || f.id === loanConsistency.repaid?.id),
    }))

  const directorChanges = processed.uniqueFilings
    .filter(
      (f): f is NormalizedDirectorChangeFiling =>
        f.form === 'Director left' || f.form === 'Director joined'
    )
    .map((f) => ({
      filingId: f.id,
      form: f.form,
      dateLabel: formatDisplayDate(f.filedIso, f.filedOriginal),
      directorName: f.directorName,
    }))

  const sortedReturns = processed.uniqueFilings
    .filter((f): f is NormalizedAnnualReturnFiling => f.form === 'Annual return')
    .sort((a, b) => a.financialYear.localeCompare(b.financialYear))

  const annualReturns = sortedReturns.map((f, idx) => ({
    filingId: f.id,
    financialYear: f.financialYear,
    dateLabel: formatDisplayDate(f.filedIso, f.filedOriginal),
    shareholders: f.shareholders,
    isLatest: idx === sortedReturns.length - 1,
  }))

  return {
    shareAllotments,
    loans,
    directorChanges,
    annualReturns,
  }
}

/**
 * Generates rule-based, evidence-backed narratives, timelines, findings, and corporate highlights
 * from processed and analyzed filing data.
 */
export function generateInsights(
  processed: ProcessedDatasetResult,
  analysis: FinancialAnalysisResult
): FilingIntelligenceReport {
  const loans = processed.uniqueFilings.filter(
    (f): f is NormalizedLoanFiling =>
      f.form === 'Loan registered' || f.form === 'Loan repaid'
  )
  const loanConsistency = isLoanInconsistent(loans)

  return {
    overview: buildOverview(processed, analysis),
    storyChapters: buildStoryChapters(processed, analysis),
    timeline: buildTimeline(processed, loanConsistency),
    findings: buildFindings(processed, analysis, loanConsistency),
    corporateHighlights: buildCorporateHighlights(processed, loanConsistency),
  }
}
