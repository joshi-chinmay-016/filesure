import { ArrowLeft, FileCheck2, FileSearch, ShieldAlert } from 'lucide-react'
import { REPORT_PAGES, type AppPage } from './navigation'

interface WorkspaceShellProps {
  activePage: Exclude<AppPage, 'landing'>
  onNavigate: (page: AppPage) => void
  companyName: string
  reportingPeriod: string
  findingsCount: number
  children: React.ReactNode
}

export function WorkspaceShell({
  activePage,
  onNavigate,
  companyName,
  reportingPeriod,
  findingsCount,
  children,
}: WorkspaceShellProps) {
  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#17243A] flex flex-col">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E7EAF0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="btn-smooth inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] text-xs font-medium text-[#334155] hover:text-[#17243A] hover:bg-[#F1F5F9] shrink-0"
              title="Back to Landing Page"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Home</span>
            </button>

            <div className="h-5 w-px bg-[#E7EAF0] shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[#17243A] text-white flex items-center justify-center shrink-0">
                <FileCheck2 className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#17243A] truncate">{companyName}</p>
                <p className="text-[11px] text-[#64748B] truncate">{reportingPeriod}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('findings')}
              className="btn-smooth hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs font-semibold text-[#B7791F] hover:bg-[#FEF3C7]"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{findingsCount} Findings</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="btn-smooth inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#17243A] text-white text-xs font-medium hover:bg-[#233654]"
            >
              <FileSearch className="w-3.5 h-3.5" />
              <span>Raw Filings</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Horizontal Page Tabs */}
        <div className="lg:hidden border-t border-[#E7EAF0] bg-white overflow-x-auto">
          <nav className="flex items-center gap-1 px-4 py-2 min-w-max" aria-label="Report pages">
            {REPORT_PAGES.map((page) => {
              const Icon = page.icon
              const isActive = activePage === page.id
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onNavigate(page.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#17243A] text-white'
                      : 'text-[#475569] hover:text-[#17243A] hover:bg-[#F8F9FB]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{page.shortLabel}</span>
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* Main Workspace Body: Sidebar + Active Inside Page */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8">
        <aside className="hidden lg:block w-60 shrink-0">
          <div className="sticky top-24 space-y-1">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Intelligence Report
            </p>
            {REPORT_PAGES.map((page) => {
              const Icon = page.icon
              const isActive = activePage === page.id
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onNavigate(page.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                    isActive
                      ? 'bg-white text-[#17243A] border border-[#E7EAF0] shadow-xs font-semibold'
                      : 'text-[#475569] hover:text-[#17243A] hover:bg-white/70 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${isActive ? 'text-[#17243A]' : 'text-[#64748B]'}`}
                    />
                    <span>{page.label}</span>
                  </span>
                  {page.id === 'findings' && (
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-[#FFFBEB] text-[#B7791F] border border-[#FDE68A] tabular-nums">
                      {findingsCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </aside>

        <main key={activePage} className="flex-1 min-w-0 page-enter">
          {children}
        </main>
      </div>
    </div>
  )
}
