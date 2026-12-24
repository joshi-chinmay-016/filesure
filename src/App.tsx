import { Suspense, lazy, useMemo, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, RotateCcw, Upload } from 'lucide-react'
import { processFilingDataset } from './services/dataNormalizer'
import { analyzeFinancials } from './services/financialAnalyzer'
import { generateInsights } from './services/insightGenerator'
import { Navbar } from './components/layout/Navbar'
import { LandingHero } from './components/layout/LandingHero'
import { WorkspaceShell } from './components/layout/WorkspaceShell'
import { REPORT_PAGES, type AppPage } from './components/layout/navigation'
import { CompanyOverview } from './components/company/CompanyOverview'
import { CompanyStory } from './components/company/CompanyStory'
import { CompanyTimeline } from './components/company/CompanyTimeline'
import { ImportantFindings } from './components/insights/ImportantFindings'
import { CorporateHighlights } from './components/company/CorporateHighlights'
import { FilingExplorer } from './components/filings/FilingExplorer'
import { MethodologyFooter } from './components/layout/MethodologyFooter'

const FinancialPerformance = lazy(() =>
  import('./components/financials/FinancialPerformance').then((m) => ({
    default: m.FinancialPerformance,
  }))
)

function App() {
  const [activePage, setActivePage] = useState<AppPage>('landing')
  const [customRawInput, setCustomRawInput] = useState<unknown>(undefined)
  const [isCustomDataset, setIsCustomDataset] = useState(false)

  const { processed, analysis, report } = useMemo(() => {
    const processedData = processFilingDataset(customRawInput)
    const analysisData = analyzeFinancials(processedData)
    const reportData = generateInsights(processedData, analysisData)
    return { processed: processedData, analysis: analysisData, report: reportData }
  }, [customRawInput])

  const navigateTo = (page: AppPage) => {
    setActivePage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLoadCustomJson = (parsedJson: unknown) => {
    setCustomRawInput(parsedJson)
    setIsCustomDataset(true)
  }

  const handleResetDataset = () => {
    setCustomRawInput(undefined)
    setIsCustomDataset(false)
  }

  if (!processed.isEnvelopeValid) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] text-[#17243A] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-[#FECACA] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#D14B4B] font-semibold">
            <AlertCircle className="w-5 h-5" />
            <span>Unable to Parse Dataset</span>
          </div>
          <p className="text-sm text-[#475569]">
            The supplied filing JSON failed top-level validation:
          </p>
          <ul className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3 space-y-1">
            {processed.issues.map((issue) => (
              <li key={issue.id}>{issue.message}</li>
            ))}
          </ul>
          {isCustomDataset && (
            <button
              type="button"
              onClick={handleResetDataset}
              className="btn-smooth inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#17243A] text-white text-xs font-medium hover:bg-[#233654]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Default Dataset</span>
            </button>
          )}
        </div>
      </div>
    )
  }

  if (activePage === 'landing') {
    return (
      <div className="min-h-screen bg-[#F8F9FB] text-[#17243A] flex flex-col">
        <Navbar companyName={report.overview.companyName} onNavigate={navigateTo} />
        <main className="flex-1">
          <LandingHero
            overview={report.overview}
            highlights={analysis.highlights}
            findings={report.findings}
            onNavigate={navigateTo}
          />
        </main>
        <MethodologyFooter />
      </div>
    )
  }

  const currentIdx = REPORT_PAGES.findIndex((p) => p.id === activePage)
  const prevPage = currentIdx > 0 ? REPORT_PAGES[currentIdx - 1] : null
  const nextPage = currentIdx < REPORT_PAGES.length - 1 ? REPORT_PAGES[currentIdx + 1] : null

  return (
    <WorkspaceShell
      activePage={activePage}
      onNavigate={navigateTo}
      companyName={report.overview.companyName}
      reportingPeriod={report.overview.reportingPeriod}
      findingsCount={report.findings.length}
    >
      <div className="space-y-10">
        {isCustomDataset && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-3 text-xs text-[#1E40AF]">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 shrink-0" />
              <span>
                Viewing custom uploaded JSON dataset ({processed.originalRecordCount} raw records).
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetDataset}
              className="inline-flex items-center gap-1 font-semibold underline hover:no-underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Tarangini Packaging</span>
            </button>
          </div>
        )}

        {activePage === 'overview' && (
          <div className="space-y-12">
            <CompanyOverview overview={report.overview} highlights={analysis.highlights} />
            <CompanyStory chapters={report.storyChapters} />
          </div>
        )}

        {activePage === 'financials' && (
          <Suspense
            fallback={
              <div className="bg-white border border-[#E7EAF0] rounded-xl p-8 text-center text-sm text-[#64748B]">
                Loading financial charts...
              </div>
            }
          >
            <FinancialPerformance
              annualSeries={analysis.annualSeries}
              revisedPairs={processed.revisedFilingPairs}
            />
          </Suspense>
        )}

        {activePage === 'timeline' && (
          <div className="space-y-12">
            <CompanyTimeline events={report.timeline} />
            <CorporateHighlights data={report.corporateHighlights} />
          </div>
        )}

        {activePage === 'findings' && <ImportantFindings findings={report.findings} />}

        {activePage === 'explorer' && (
          <FilingExplorer
            processed={processed}
            isCustomDataset={isCustomDataset}
            onLoadCustomJson={handleLoadCustomJson}
            onResetDataset={handleResetDataset}
          />
        )}

        {activePage === 'methodology' && (
          <div className="bg-white border border-[#E7EAF0] rounded-xl overflow-hidden">
            <MethodologyFooter />
          </div>
        )}

        {/* Inside-page Previous / Next Footer Navigation */}
        <div className="pt-6 border-t border-[#E7EAF0] flex items-center justify-between gap-4">
          {prevPage ? (
            <button
              type="button"
              onClick={() => navigateTo(prevPage.id)}
              className="btn-smooth inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E7EAF0] bg-white text-xs sm:text-sm font-medium text-[#17243A] hover:bg-[#F8F9FB]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{prevPage.label}</span>
            </button>
          ) : (
            <div />
          )}

          {nextPage && (
            <button
              type="button"
              onClick={() => navigateTo(nextPage.id)}
              className="btn-smooth inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#17243A] text-white text-xs sm:text-sm font-medium hover:bg-[#233654]"
            >
              <span>Next: {nextPage.label}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </WorkspaceShell>
  )
}

export default App
