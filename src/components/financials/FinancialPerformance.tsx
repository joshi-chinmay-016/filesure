import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3, Info, TrendingUp } from 'lucide-react'
import type { AnnualFinancialRecord, RevisedFilingPair } from '../../types/filing'
import { formatCompactInr } from '../../utils/currencyUtils'

interface FinancialPerformanceProps {
  annualSeries: AnnualFinancialRecord[]
  revisedPairs: RevisedFilingPair[]
}

interface ChartDatum {
  fy: string
  revenueLakhs: number | null
  profitLakhs: number | null
  profitMarginPct: number | null
  isMissing: boolean
  isRevised: boolean
  sourceFilingId: string | null
}

function CustomFinancialTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ payload: ChartDatum }>
  label?: string
}) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0].payload

  if (item.isMissing) {
    return (
      <div className="bg-white border border-[#E7EAF0] rounded-lg shadow-lg p-3 text-xs">
        <p className="font-semibold text-[#17243A]">FY {label}</p>
        <p className="mt-1 text-[#B7791F] font-medium">
          Missing — No accounts filing in dataset
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-[#E7EAF0] rounded-lg shadow-lg p-3 text-xs space-y-1">
      <div className="flex items-center justify-between gap-4 border-b border-[#E7EAF0] pb-1">
        <span className="font-semibold text-[#17243A]">FY {label}</span>
        <span className="font-mono-code text-[11px] text-[#64748B]">
          {item.sourceFilingId}
          {item.isRevised ? ' (Revised)' : ''}
        </span>
      </div>
      <p className="text-[#334155] tabular-nums">
        Revenue:{' '}
        <span className="font-semibold text-[#17243A]">
          ₹{item.revenueLakhs?.toLocaleString('en-IN', { maximumFractionDigits: 2 })}L
        </span>
      </p>
      <p className="text-[#334155] tabular-nums">
        Profit / Loss:{' '}
        <span
          className={`font-semibold ${
            (item.profitLakhs ?? 0) >= 0 ? 'text-[#16845B]' : 'text-[#D14B4B]'
          }`}
        >
          {(item.profitLakhs ?? 0) < 0 ? '-' : ''}₹
          {Math.abs(item.profitLakhs ?? 0).toLocaleString('en-IN', {
            maximumFractionDigits: 2,
          })}
          L
        </span>
      </p>
      {item.profitMarginPct !== null && (
        <p className="text-[#334155] tabular-nums">
          Net Margin:{' '}
          <span className="font-semibold text-[#17243A]">{item.profitMarginPct.toFixed(2)}%</span>
        </p>
      )}
    </div>
  )
}

export function FinancialPerformance({ annualSeries, revisedPairs }: FinancialPerformanceProps) {
  const [chartMode, setChartMode] = useState<'revenue_profit' | 'margin'>('revenue_profit')
  const [showRevisionComparison, setShowRevisionComparison] = useState(false)

  const chartData: ChartDatum[] = annualSeries.map((r) => ({
    fy: r.financialYear,
    revenueLakhs: r.revenueLakhs,
    profitLakhs: r.profitLakhs,
    profitMarginPct: r.profitMarginPct,
    isMissing: r.isMissing,
    isRevised: r.isRevised,
    sourceFilingId: r.sourceFilingId,
  }))

  return (
    <section id="financials" className="scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Section 03 · Financial Performance
          </p>
          <div className="mt-1 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#17243A]" />
            <h2 className="text-2xl font-semibold tracking-tight text-[#17243A]">
              Revenue, Profit & Margins
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-[#475569]">
            All figures normalized from rupees, lakhs, and crores into INR. Missing FY 2020–21 is
            preserved as a gap, never zero.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-white border border-[#E7EAF0] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setChartMode('revenue_profit')}
            className={`btn-smooth px-3 py-1.5 rounded-md text-xs font-medium ${
              chartMode === 'revenue_profit'
                ? 'bg-[#17243A] text-white'
                : 'text-[#475569] hover:text-[#17243A]'
            }`}
          >
            Revenue & Profit (₹L)
          </button>
          <button
            type="button"
            onClick={() => setChartMode('margin')}
            className={`btn-smooth px-3 py-1.5 rounded-md text-xs font-medium ${
              chartMode === 'margin'
                ? 'bg-[#17243A] text-white'
                : 'text-[#475569] hover:text-[#17243A]'
            }`}
          >
            Profit Margin (%)
          </button>
        </div>
      </div>

      {/* Revised FY 2021-22 Notice & Side-by-Side Comparison */}
      {revisedPairs.length > 0 && (
        <div className="mb-6 bg-white border border-[#E7EAF0] rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#17243A] mt-0.5 shrink-0" />
              <p className="text-xs sm:text-sm text-[#334155]">
                <span className="font-semibold text-[#17243A]">Revised Accounts Selected:</span>{' '}
                FY 2021–22 uses revised filing{' '}
                <span className="font-mono-code font-semibold text-[#17243A]">S1171</span>{' '}
                (₹412.9L revenue, ₹29.8L profit) instead of original{' '}
                <span className="font-mono-code">S1166</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRevisionComparison((prev) => !prev)}
              className="btn-smooth text-xs font-medium px-3 py-1.5 rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] text-[#17243A] hover:bg-[#F1F5F9]"
            >
              {showRevisionComparison ? 'Hide Original vs Revised' : 'Compare Original vs Revised'}
            </button>
          </div>

          {showRevisionComparison &&
            revisedPairs.map((pair) => (
              <div
                key={pair.financialYear}
                className="mt-4 pt-4 border-t border-[#E7EAF0] grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {pair.superseded.map((orig) => (
                  <div
                    key={orig.id}
                    className="rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-[#64748B]">
                        Original ({orig.id}) — Superseded
                      </span>
                      <span className="font-mono-code text-[#64748B]">{orig.filedIso}</span>
                    </div>
                    <p className="text-[#334155] tabular-nums">
                      Revenue: <span className="font-medium">{formatCompactInr(orig.revenueInr)}</span>{' '}
                      · Profit: <span className="font-medium">{formatCompactInr(orig.profitInr)}</span>
                    </p>
                  </div>
                ))}
                <div className="rounded-lg bg-[#ECFDF5]/60 border border-[#A7F3D0] p-3.5 text-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-[#16845B]">
                      Revised ({pair.preferred.id}) — Preferred
                    </span>
                    <span className="font-mono-code text-[#16845B]">
                      {pair.preferred.filedIso}
                    </span>
                  </div>
                  <p className="text-[#17243A] tabular-nums">
                    Revenue:{' '}
                    <span className="font-semibold">
                      {formatCompactInr(pair.preferred.revenueInr)}
                    </span>{' '}
                    · Profit:{' '}
                    <span className="font-semibold">
                      {formatCompactInr(pair.preferred.profitInr)}
                    </span>
                  </p>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Recharts Container */}
      <div className="bg-white border border-[#E7EAF0] rounded-xl p-4 sm:p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#64748B]" />
            <h3 className="text-sm font-semibold text-[#17243A]">
              {chartMode === 'revenue_profit'
                ? 'Annual Revenue & Profit / Loss (₹ Lakhs)'
                : 'Annual Net Profit Margin (%)'}
            </h3>
          </div>
          <span className="text-xs text-[#B7791F] font-medium">
            Gap at FY 2020–21 = Missing Filing
          </span>
        </div>

        <div className="w-full h-72 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'revenue_profit' ? (
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                <XAxis
                  dataKey="fy"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#E7EAF0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `₹${v}L`}
                />
                <Tooltip content={<CustomFinancialTooltip />} />
                <ReferenceLine y={0} stroke="#CBD5E1" />
                <Bar dataKey="revenueLakhs" name="Revenue (₹L)" fill="#17243A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profitLakhs" name="Profit / Loss (₹L)" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={`profit-cell-${entry.fy}`}
                      fill={
                        entry.profitLakhs === null
                          ? 'transparent'
                          : entry.profitLakhs >= 0
                            ? '#16845B'
                            : '#D14B4B'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                <XAxis
                  dataKey="fy"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#E7EAF0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip content={<CustomFinancialTooltip />} />
                <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="profitMarginPct"
                  name="Net Profit Margin (%)"
                  stroke="#17243A"
                  strokeWidth={2.5}
                  connectNulls={false}
                  dot={{ r: 4, fill: '#17243A', strokeWidth: 2, stroke: '#FFFFFF' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Annual Financial Breakdown Table */}
      <div className="bg-white border border-[#E7EAF0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-[#E7EAF0] text-xs font-semibold text-[#475569]">
                <th className="py-3 px-4">Financial Year</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4 text-right">YoY Growth</th>
                <th className="py-3 px-4 text-right">Profit / Loss</th>
                <th className="py-3 px-4 text-right">Net Margin</th>
                <th className="py-3 px-4">Source Filing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAF0]">
              {annualSeries.map((row) => {
                if (row.isMissing) {
                  return (
                    <tr key={row.financialYear} className="bg-[#FFFBEB]/60">
                      <td className="py-3 px-4 font-medium text-[#17243A]">{row.financialYear}</td>
                      <td colSpan={4} className="py-3 px-4 text-xs font-medium text-[#B7791F]">
                        Missing — No accounts record found in supplied dataset (not treated as zero)
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs text-[#64748B]">—</td>
                    </tr>
                  )
                }

                const isPositiveProfit = (row.profitInr ?? 0) >= 0
                return (
                  <tr key={row.financialYear} className="hover:bg-[#F8F9FB] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#17243A] whitespace-nowrap">
                      {row.financialYear}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-[#17243A] tabular-nums whitespace-nowrap">
                      {row.revenueInr !== null ? formatCompactInr(row.revenueInr) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                      {row.revenueGrowthPct === null ? (
                        <span className="text-[#64748B]">—</span>
                      ) : (
                        <span
                          className={
                            row.revenueGrowthPct >= 0 ? 'text-[#16845B]' : 'text-[#D14B4B]'
                          }
                        >
                          {row.revenueGrowthPct >= 0 ? '+' : ''}
                          {row.revenueGrowthPct.toFixed(1)}%
                          {!row.isConsecutiveComparison && (
                            <span
                              className="ml-1 text-[10px] text-[#B7791F]"
                              title={`Compared against FY ${row.comparisonFinancialYear} due to missing FY 2020-21`}
                            >
                              (vs {row.comparisonFinancialYear})
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-medium tabular-nums whitespace-nowrap ${
                        isPositiveProfit ? 'text-[#16845B]' : 'text-[#D14B4B]'
                      }`}
                    >
                      {row.profitInr !== null ? formatCompactInr(row.profitInr) : '—'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right tabular-nums whitespace-nowrap ${
                        (row.profitMarginPct ?? 0) >= 0 ? 'text-[#334155]' : 'text-[#D14B4B]'
                      }`}
                    >
                      {row.profitMarginPct !== null ? `${row.profitMarginPct.toFixed(2)}%` : '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-[#F8F9FB] border border-[#E7EAF0] text-[#17243A]">
                        {row.sourceFilingId}
                      </span>
                      {row.isRevised && (
                        <span className="ml-1.5 text-[11px] font-medium text-[#16845B] bg-[#ECFDF5] px-1.5 py-0.5 rounded">
                          Revised
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
