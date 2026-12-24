import { AlertTriangle, Clock } from 'lucide-react'
import type { TimelineEvent } from '../../services/insightGenerator'

interface CompanyTimelineProps {
  events: TimelineEvent[]
}

const CATEGORY_STYLES: Record<TimelineEvent['category'], string> = {
  incorporation: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  capital: 'bg-[#ECFDF5] text-[#16845B] border-[#A7F3D0]',
  loan: 'bg-[#FFFBEB] text-[#B7791F] border-[#FDE68A]',
  governance: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  accounts: 'bg-[#F8F9FB] text-[#17243A] border-[#E7EAF0]',
  annual_return: 'bg-[#F8F9FB] text-[#475569] border-[#E7EAF0]',
  other: 'bg-[#F8F9FB] text-[#475569] border-[#E7EAF0]',
}

export function CompanyTimeline({ events }: CompanyTimelineProps) {
  return (
    <section id="timeline" className="scroll-mt-20">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Section 04 · Chronological History
        </p>
        <div className="mt-1 flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#17243A]" />
          <h2 className="text-2xl font-semibold tracking-tight text-[#17243A]">
            Company Timeline
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-[#475569]">
          All {events.length} unique filings ordered by normalized filing date. Chronological
          inconsistencies are flagged without altering source dates.
        </p>
      </div>

      <div className="bg-white border border-[#E7EAF0] rounded-xl p-5 sm:p-6">
        <ol className="relative border-l border-[#E7EAF0] ml-2.5 space-y-6">
          {events.map((ev) => (
            <li key={ev.id} className="pl-6 relative">
              <span
                className={`absolute -left-[7px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                  ev.hasChronologicalWarning ? 'bg-[#D14B4B]' : 'bg-[#17243A]'
                }`}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#17243A] tabular-nums">
                    {ev.dateLabel}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                      CATEGORY_STYLES[ev.category]
                    }`}
                  >
                    {ev.form}
                  </span>
                  {ev.isRevised && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#16845B] border border-[#A7F3D0]">
                      Revised
                    </span>
                  )}
                </div>

                <span className="font-mono-code text-[11px] font-medium px-2 py-0.5 rounded bg-[#F8F9FB] border border-[#E7EAF0] text-[#334155]">
                  {ev.filingId}
                </span>
              </div>

              <h3 className="mt-1.5 text-sm font-semibold text-[#17243A]">{ev.title}</h3>
              <p className="mt-0.5 text-sm text-[#475569]">{ev.description}</p>

              {ev.hasChronologicalWarning && ev.chronologicalWarningText && (
                <div className="mt-2 inline-flex items-start gap-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#991B1B]">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#D14B4B] mt-0.5 shrink-0" />
                  <span>{ev.chronologicalWarningText}</span>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
