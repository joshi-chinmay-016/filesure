import { useState, type MouseEvent } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  FileSearch,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react'
import type { FinancialHighlights } from '../../types/filing'
import type { CompanyOverviewSummary, StructuredFinding } from '../../services/insightGenerator'
import { formatCompactInr } from '../../utils/currencyUtils'
import type { AppPage } from './navigation'

interface LandingHeroProps {
  overview: CompanyOverviewSummary
  highlights: FinancialHighlights
  findings: StructuredFinding[]
  onNavigate: (page: AppPage) => void
}

export function LandingHero({ overview, highlights, findings, onNavigate }: LandingHeroProps) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 })

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({
      rotateX: Number((-y * 8).toFixed(2)),
      rotateY: Number((x * 10).toFixed(2)),
    })
  }

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 })
  }

  const latest = highlights.latestAvailable
  const highSeverityCount = findings.filter((f) => f.severity === 'high').length

  const modules: Array<{
    page: Exclude<AppPage, 'landing'>
    title: string
    desc: string
    meta: string
    icon: typeof Building2
  }> = [
    {
      page: 'overview',
      title: 'Overview & Story',
      desc: 'Company profile, key KPIs, and 5 evidence-backed narrative chapters.',
      meta: '5 Chapters',
      icon: Building2,
    },
    {
      page: 'financials',
      title: 'Financial Performance',
      desc: 'Normalized INR charts, YoY growth, margins, and revised FY 2021–22 comparison.',
      meta: `${highlights.availableAccountsYears} Reported FYs`,
      icon: BarChart3,
    },
    {
      page: 'timeline',
      title: 'Timeline & Corporate',
      desc: 'Chronological events, director changes, loans, and shareholder history.',
      meta: `${overview.uniqueFilingCount} Events`,
      icon: Clock,
    },
    {
      page: 'explorer',
      title: 'Filing Explorer',
      desc: 'Search all raw filings, inspect JSON payloads, or test custom JSON datasets.',
      meta: `${overview.rawRecordCount} Raw Records`,
      icon: FileSearch,
    },
  ]

  return (
    <div className="bg-white">
      <section
        id="top"
        className="scroll-mt-16 relative overflow-hidden border-b border-[#E7EAF0]"
      >
        <div
          className="absolute inset-0 bg-editorial-grid opacity-45 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Pitch */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8F9FB] border border-[#E7EAF0] text-xs font-medium text-[#334155]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#16845B]" />
                <span>Evidence-Based Corporate Filing Intelligence</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#17243A] leading-[1.15]">
                Turn raw statutory filings into an auditable business story.
              </h1>

              <p className="text-base sm:text-lg text-[#475569] max-w-2xl leading-relaxed">
                FileSure parses raw JSON company filings locally, normalizes mixed currency units and
                date formats, isolates duplicates and restatements, and surfaces what actually
                happened—in roughly one minute.
              </p>

              {/* Epistemic Distinction: Facts vs Insights vs Unknowns */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17243A]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16845B]" />
                    <span>1. Facts</span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                    Directly stated in source filings with traceable IDs.
                  </p>
                </div>
                <div className="rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17243A]">
                    <FileSearch className="w-3.5 h-3.5 text-[#17243A]" />
                    <span>2. Insights</span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                    Normalized growth rates, margins, and anomaly flags.
                  </p>
                </div>
                <div className="rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17243A]">
                    <HelpCircle className="w-3.5 h-3.5 text-[#B7791F]" />
                    <span>3. Unknowns</span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                    Gaps and unexplained swings marked without guessing.
                  </p>
                </div>
              </div>

              {/* Smooth Tactile CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('overview')}
                  className="btn-smooth inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#17243A] text-white text-sm font-medium hover:bg-[#233654] shadow-sm"
                >
                  <span>Open Intelligence Report</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('findings')}
                  className="btn-smooth inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-[#E7EAF0] text-[#17243A] text-sm font-medium hover:bg-[#F8F9FB] hover:border-[#CBD5E1]"
                >
                  <AlertTriangle className="w-4 h-4 text-[#B7791F]" />
                  <span>Review {findings.length} Key Findings</span>
                </button>
              </div>
            </div>

            {/* Right 3D Perspective Intelligence Dossier */}
            <div
              className="lg:col-span-5 perspective-stage"
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <div
                className="preserve-3d relative rounded-2xl border border-[#E7EAF0] bg-white p-6 shadow-[0_20px_50px_-20px_rgba(23,36,58,0.16)] transition-transform duration-300 ease-out"
                style={{
                  transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                }}
              >
                <div
                  className="flex items-start justify-between gap-3 pb-4 border-b border-[#E7EAF0]"
                  style={{ transform: 'translateZ(18px)' }}
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Active Dossier
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-[#17243A]">
                      {overview.companyName}
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">{overview.reportingPeriod}</p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#16845B] border border-[#A7F3D0]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16845B]" />
                    Verified
                  </span>
                </div>

                <div
                  className="grid grid-cols-2 gap-3 py-4"
                  style={{ transform: 'translateZ(26px)' }}
                >
                  <div className="rounded-xl bg-[#F8F9FB] border border-[#E7EAF0] p-3.5">
                    <p className="text-xs text-[#64748B] font-medium">Latest Revenue</p>
                    <p className="mt-1 text-xl font-semibold text-[#17243A] tabular-nums">
                      {latest ? formatCompactInr(latest.revenueInr) : '—'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#475569] font-mono-code">
                      {latest ? `FY ${latest.financialYear} · ${latest.sourceFilingId}` : ''}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F8F9FB] border border-[#E7EAF0] p-3.5">
                    <p className="text-xs text-[#64748B] font-medium">Latest Net Profit</p>
                    <p className="mt-1 text-xl font-semibold text-[#16845B] tabular-nums">
                      {latest ? formatCompactInr(latest.profitInr) : '—'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#475569] tabular-nums">
                      {latest?.profitMarginPct !== null && latest?.profitMarginPct !== undefined
                        ? `${latest.profitMarginPct.toFixed(2)}% margin`
                        : ''}
                    </p>
                  </div>
                </div>

                <div
                  className="space-y-2.5 pt-2 border-t border-[#E7EAF0]"
                  style={{ transform: 'translateZ(14px)' }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569]">Unique filings / Raw records</span>
                    <span className="font-semibold text-[#17243A] tabular-nums font-mono-code">
                      {overview.uniqueFilingCount} / {overview.rawRecordCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569]">Missing financial year</span>
                    <span className="font-semibold text-[#B7791F] font-mono-code">
                      {highlights.missingAccountsYears.length > 0
                        ? `FY ${highlights.missingAccountsYears.join(', ')}`
                        : 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569]">High-priority flags</span>
                    <span className="font-semibold text-[#D14B4B] tabular-nums">
                      {highSeverityCount} requiring verification
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E7EAF0] flex items-center justify-between">
                  <span className="text-[11px] text-[#64748B]">
                    100% local deterministic processing
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('financials')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#17243A] hover:underline"
                  >
                    <span>View Charts</span>
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Inside-Pages Directory */}
      <section className="bg-[#F8F9FB] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Report Workspace
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#17243A]">
              Explore Inside Modules
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {modules.map((mod) => {
              const Icon = mod.icon
              return (
                <button
                  key={mod.page}
                  type="button"
                  onClick={() => onNavigate(mod.page)}
                  className="card-elevate text-left bg-white border border-[#E7EAF0] rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="w-9 h-9 rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] flex items-center justify-center text-[#17243A]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[11px] font-medium text-[#475569] bg-[#F8F9FB] border border-[#E7EAF0] rounded-full px-2.5 py-0.5">
                        {mod.meta}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#17243A]">{mod.title}</h3>
                    <p className="mt-1 text-xs text-[#475569] leading-relaxed">{mod.desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#17243A]">
                    <span>Open Page</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
