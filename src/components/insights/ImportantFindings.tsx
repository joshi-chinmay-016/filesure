import { useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import type { FindingSeverity, StructuredFinding } from '../../services/insightGenerator'

interface ImportantFindingsProps {
  findings: StructuredFinding[]
}

const SEVERITY_CONFIG: Record<
  FindingSeverity,
  { label: string; badge: string; border: string; icon: typeof AlertTriangle }
> = {
  high: {
    label: 'High Priority',
    badge: 'bg-[#FEF2F2] text-[#D14B4B] border-[#FECACA]',
    border: 'border-l-4 border-l-[#D14B4B]',
    icon: AlertTriangle,
  },
  medium: {
    label: 'Needs Review',
    badge: 'bg-[#FFFBEB] text-[#B7791F] border-[#FDE68A]',
    border: 'border-l-4 border-l-[#B7791F]',
    icon: AlertCircle,
  },
  info: {
    label: 'Restatement / Info',
    badge: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    border: 'border-l-4 border-l-[#17243A]',
    icon: Info,
  },
}

export function ImportantFindings({ findings }: ImportantFindingsProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | FindingSeverity>('all')

  const filtered = useMemo(() => {
    if (severityFilter === 'all') return findings
    return findings.filter((f) => f.severity === severityFilter)
  }, [findings, severityFilter])

  return (
    <section id="findings" className="scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Audit & Data Quality Findings
          </p>
          <div className="mt-1 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#17243A]" />
            <h2 className="text-2xl font-semibold tracking-tight text-[#17243A]">
              Important Findings
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-[#475569]">
            Prioritized data-quality, chronological, and financial movement flags requiring
            professional verification.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-lg bg-white border border-[#E7EAF0] p-1 self-start sm:self-auto">
          {(
            [
              ['all', `All (${findings.length})`],
              ['high', 'High Priority'],
              ['medium', 'Needs Review'],
              ['info', 'Info'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSeverityFilter(key)}
              className={`btn-smooth px-3 py-1.5 rounded-md text-xs font-medium ${
                severityFilter === key
                  ? 'bg-[#17243A] text-white'
                  : 'text-[#475569] hover:text-[#17243A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((finding) => {
          const cfg = SEVERITY_CONFIG[finding.severity]
          const Icon = cfg.icon
          return (
            <article
              key={finding.id}
              className={`card-elevate bg-white border border-[#E7EAF0] ${cfg.border} rounded-xl p-5 sm:p-6`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div className="flex items-start gap-2.5">
                  <Icon className="w-5 h-5 text-[#17243A] mt-0.5 shrink-0" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${cfg.badge}`}
                      >
                        {cfg.label}
                      </span>
                      <span className="text-xs font-medium text-[#64748B]">
                        {finding.categoryLabel}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#17243A]">
                      {finding.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {finding.sourceFilingIds.map((id) => (
                    <span
                      key={id}
                      className="font-mono-code text-[11px] font-medium px-2 py-0.5 rounded bg-[#F8F9FB] border border-[#E7EAF0] text-[#334155]"
                    >
                      {id}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                    1. What happened?
                  </p>
                  <p className="text-[#17243A] leading-relaxed">{finding.whatHappened}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                    2. Why does it matter?
                  </p>
                  <p className="text-[#334155] leading-relaxed">{finding.whyItMatters}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                    3. How was it handled?
                  </p>
                  <p className="text-[#334155] leading-relaxed">{finding.howItWasHandled}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                    4. What should you verify?
                  </p>
                  <p className="text-[#17243A] font-medium leading-relaxed">
                    {finding.whatToVerify}
                  </p>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
