import { Briefcase, Landmark, UserCheck, Users } from 'lucide-react'
import type { CorporateHighlightsData } from '../../services/insightGenerator'
import { formatCompactInr, formatExactInr } from '../../utils/currencyUtils'

interface CorporateHighlightsProps {
  data: CorporateHighlightsData
}

export function CorporateHighlights({ data }: CorporateHighlightsProps) {
  return (
    <section id="corporate" className="scroll-mt-20">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Section 06 · Corporate & Governance Events
        </p>
        <div className="mt-1 flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-[#17243A]" />
          <h2 className="text-2xl font-semibold tracking-tight text-[#17243A]">
            Corporate Highlights
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-[#475569]">
          Summary of capital raises, debt facilities, board changes, and annual-return shareholder
          disclosures.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Share Allotment */}
        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17243A] mb-3">
            <Briefcase className="w-4 h-4 text-[#16845B]" />
            <span>Equity Capital & Share Allotments</span>
          </div>
          {data.shareAllotments.length === 0 ? (
            <p className="text-sm text-[#64748B]">No share allotments recorded.</p>
          ) : (
            <ul className="space-y-3">
              {data.shareAllotments.map((item) => (
                <li
                  key={item.filingId}
                  className="rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#17243A]">{item.dateLabel}</span>
                    <span className="font-mono-code text-xs text-[#475569]">{item.filingId}</span>
                  </div>
                  <p className="mt-1 text-[#334155] tabular-nums">
                    Allotted <span className="font-semibold">{item.shares.toLocaleString('en-IN')}</span>{' '}
                    shares, raising{' '}
                    <span className="font-semibold text-[#16845B]">
                      {formatCompactInr(item.raisedInr)}
                    </span>{' '}
                    ({formatExactInr(item.raisedInr)}).
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Loan Activity */}
        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17243A] mb-3">
            <Landmark className="w-4 h-4 text-[#B7791F]" />
            <span>Loan Activity</span>
          </div>
          {data.loans.length === 0 ? (
            <p className="text-sm text-[#64748B]">No loan records found.</p>
          ) : (
            <ul className="space-y-3">
              {data.loans.map((loan) => (
                <li
                  key={loan.filingId}
                  className={`rounded-lg border p-3.5 text-sm ${
                    loan.hasChronologicalWarning
                      ? 'bg-[#FEF2F2]/60 border-[#FECACA]'
                      : 'bg-[#F8F9FB] border-[#E7EAF0]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#17243A]">
                      {loan.form} · {loan.dateLabel}
                    </span>
                    <span className="font-mono-code text-xs text-[#475569]">{loan.filingId}</span>
                  </div>
                  <p className="mt-1 text-[#334155] tabular-nums">
                    Lender: <span className="font-medium">{loan.lender}</span> · Amount:{' '}
                    <span className="font-semibold">{formatCompactInr(loan.amountInr)}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Director Changes */}
        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17243A] mb-3">
            <UserCheck className="w-4 h-4 text-[#17243A]" />
            <span>Director Changes</span>
          </div>
          {data.directorChanges.length === 0 ? (
            <p className="text-sm text-[#64748B]">No director changes recorded.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.directorChanges.map((dc) => (
                <li
                  key={dc.filingId}
                  className="flex items-center justify-between rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <span className="font-semibold text-[#17243A]">{dc.directorName}</span>
                    <span className="text-[#475569]">
                      {' '}
                      — {dc.form === 'Director left' ? 'Left' : 'Joined'} ({dc.dateLabel})
                    </span>
                  </div>
                  <span className="font-mono-code text-xs text-[#475569]">{dc.filingId}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Shareholder Disclosures */}
        <div className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17243A] mb-3">
            <Users className="w-4 h-4 text-[#17243A]" />
            <span>Shareholder Count (Annual Returns)</span>
          </div>
          {data.annualReturns.length === 0 ? (
            <p className="text-sm text-[#64748B]">No annual returns recorded.</p>
          ) : (
            <>
              <ul className="space-y-2">
                {data.annualReturns.map((ar) => (
                  <li
                    key={ar.filingId}
                    className="flex items-center justify-between rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#17243A]">FY {ar.financialYear}</span>
                      <span className="text-[#334155] tabular-nums">
                        · {ar.shareholders} shareholders
                      </span>
                      {ar.isLatest && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                          Latest Available
                        </span>
                      )}
                    </div>
                    <span className="font-mono-code text-xs text-[#475569]">{ar.filingId}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-[#64748B]">
                Note: Represents the latest available annual-return disclosure (FY 2022–23), not
                necessarily the company&apos;s current shareholder count.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
