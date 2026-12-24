import { Building2, Calendar, FileStack, Users } from 'lucide-react'
import type { FinancialHighlights } from '../../types/filing'
import type { CompanyOverviewSummary } from '../../services/insightGenerator'
import { formatCompactInr, formatExactInr } from '../../utils/currencyUtils'

interface CompanyOverviewProps {
  overview: CompanyOverviewSummary
  highlights: FinancialHighlights
}

export function CompanyOverview({ overview, highlights }: CompanyOverviewProps) {
  const latest = highlights.latestAvailable

  return (
    <section id="overview" className="scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Section 01 · Company Profile
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#17243A]">
            {overview.companyName}
          </h2>
        </div>
        <div className="text-xs font-medium text-[#475569] bg-white border border-[#E7EAF0] rounded-lg px-3 py-1.5 self-start sm:self-auto">
          Reporting Period: <span className="text-[#17243A] font-semibold">{overview.reportingPeriod}</span>
        </div>
      </div>

      {/* Summary Banner */}
      <div className="bg-white border border-[#E7EAF0] rounded-xl p-5 sm:p-6 mb-6">
        <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
          {overview.summaryText}
        </p>
        <div className="mt-4 pt-4 border-t border-[#E7EAF0] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#475569]">
          {overview.initialDirectors.length > 0 && (
            <div>
              <span className="text-[#64748B]">Initial Directors: </span>
              <span className="font-medium text-[#17243A]">
                {overview.initialDirectors.join(', ')}
              </span>
            </div>
          )}
          {overview.initialCapitalInr !== null && (
            <div>
              <span className="text-[#64748B]">Initial Share Capital: </span>
              <span className="font-medium text-[#17243A] tabular-nums">
                {formatExactInr(overview.initialCapitalInr)}
              </span>
            </div>
          )}
          {overview.latestAnnualReturnShareholders && (
            <div>
              <span className="text-[#64748B]">Latest Annual-Return Shareholders: </span>
              <span className="font-medium text-[#17243A] tabular-nums">
                {overview.latestAnnualReturnShareholders.count} (FY{' '}
                {overview.latestAnnualReturnShareholders.financialYear},{' '}
                <span className="font-mono-code">{overview.latestAnnualReturnShareholders.filingId}</span>)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Essential 4-Card KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Incorporation Date</span>
            <Calendar className="w-4 h-4 text-[#64748B]" />
          </div>
          <p className="mt-2 text-xl font-semibold text-[#17243A]">
            {overview.incorporationDateLabel}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Source: S1001</p>
        </div>

        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Unique Filings</span>
            <FileStack className="w-4 h-4 text-[#64748B]" />
          </div>
          <p className="mt-2 text-xl font-semibold text-[#17243A] tabular-nums">
            {overview.uniqueFilingCount}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            From {overview.rawRecordCount} raw records (1 duplicate)
          </p>
        </div>

        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Latest Revenue</span>
            <Building2 className="w-4 h-4 text-[#64748B]" />
          </div>
          <p className="mt-2 text-xl font-semibold text-[#17243A] tabular-nums">
            {latest ? formatCompactInr(latest.revenueInr) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            {latest ? `FY ${latest.financialYear} (${latest.sourceFilingId})` : 'No data'}
          </p>
        </div>

        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Latest Profit & Margin</span>
            <Users className="w-4 h-4 text-[#16845B]" />
          </div>
          <p className="mt-2 text-xl font-semibold text-[#16845B] tabular-nums">
            {latest ? formatCompactInr(latest.profitInr) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#475569] tabular-nums">
            {latest?.profitMarginPct !== null && latest?.profitMarginPct !== undefined
              ? `${latest.profitMarginPct.toFixed(2)}% net margin`
              : '—'}
          </p>
        </div>
      </div>
    </section>
  )
}
