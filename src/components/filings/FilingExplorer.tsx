import { useMemo, useState } from 'react'
import { Eye, Filter, RotateCcw, Search, Upload, X } from 'lucide-react'
import type { NormalizedFiling, ProcessedDatasetResult } from '../../types/filing'
import { formatCompactInr } from '../../utils/currencyUtils'

interface FilingExplorerProps {
  processed: ProcessedDatasetResult
  isCustomDataset?: boolean
  onLoadCustomJson?: (parsedJson: unknown) => void
  onResetDataset?: () => void
}

function getFilingNotes(
  filing: NormalizedFiling,
  duplicateRawIndices: Set<number>,
  supersededIds: Map<string, string>
): { status: string; statusStyle: string; notes: string } {
  if ('isUnknownForm' in filing) {
    return {
      status: 'Unrecognized Form',
      statusStyle: 'bg-[#FFFBEB] text-[#B7791F] border-[#FDE68A]',
      notes: 'Preserved without field normalization',
    }
  }

  if (duplicateRawIndices.has(filing.rawIndex)) {
    return {
      status: 'Duplicate',
      statusStyle: 'bg-[#FFFBEB] text-[#B7791F] border-[#FDE68A]',
      notes: `Duplicate of ${filing.id} (${filing.filedOriginal}); excluded from totals`,
    }
  }

  const supersededBy = supersededIds.get(filing.id)
  if (supersededBy) {
    return {
      status: 'Superseded',
      statusStyle: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
      notes: `Original FY ${filing.financialYear} filing; superseded by ${supersededBy}`,
    }
  }

  if (filing.form === 'Accounts' && filing.isRevised) {
    return {
      status: 'Revised (Preferred)',
      statusStyle: 'bg-[#ECFDF5] text-[#16845B] border-[#A7F3D0]',
      notes: `Rev: ${formatCompactInr(filing.revenueInr)} · Profit: ${formatCompactInr(filing.profitInr)}`,
    }
  }

  switch (filing.form) {
    case 'Incorporation':
      return {
        status: 'Valid',
        statusStyle: 'bg-[#F8F9FB] text-[#334155] border-[#E7EAF0]',
        notes: `Directors: ${filing.directors.join(', ')}`,
      }
    case 'Accounts':
      return {
        status: 'Valid',
        statusStyle: 'bg-[#F8F9FB] text-[#334155] border-[#E7EAF0]',
        notes: `Rev: ${formatCompactInr(filing.revenueInr)} · Profit: ${formatCompactInr(filing.profitInr)} (${filing.unitOriginal})`,
      }
    case 'Annual return':
      return {
        status: 'Valid',
        statusStyle: 'bg-[#F8F9FB] text-[#334155] border-[#E7EAF0]',
        notes: `${filing.shareholders} shareholders`,
      }
    case 'Share allotment':
      return {
        status: 'Valid',
        statusStyle: 'bg-[#F8F9FB] text-[#334155] border-[#E7EAF0]',
        notes: `${filing.shares.toLocaleString('en-IN')} shares · ${formatCompactInr(filing.raisedInr)}`,
      }
    case 'Loan registered':
    case 'Loan repaid':
      return {
        status: 'Valid',
        statusStyle: 'bg-[#F8F9FB] text-[#334155] border-[#E7EAF0]',
        notes: `${filing.lender} · ${formatCompactInr(filing.amountInr)}`,
      }
    case 'Director left':
    case 'Director joined':
      return {
        status: 'Valid',
        statusStyle: 'bg-[#F8F9FB] text-[#334155] border-[#E7EAF0]',
        notes: filing.directorName,
      }
  }
}

export function FilingExplorer({
  processed,
  isCustomDataset = false,
  onLoadCustomJson,
  onResetDataset,
}: FilingExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedForm, setSelectedForm] = useState('ALL')
  const [selectedFy, setSelectedFy] = useState('ALL')
  const [inspectedFiling, setInspectedFiling] = useState<NormalizedFiling | null>(null)
  const [showJsonModal, setShowJsonModal] = useState(false)
  const [jsonInputText, setJsonInputText] = useState('')
  const [jsonParseError, setJsonParseError] = useState<string | null>(null)

  const handleApplyCustomJson = () => {
    try {
      const parsed: unknown = JSON.parse(jsonInputText)
      setJsonParseError(null)
      setShowJsonModal(false)
      onLoadCustomJson?.(parsed)
    } catch (err) {
      setJsonParseError(err instanceof Error ? err.message : 'Invalid JSON syntax')
    }
  }

  const duplicateRawIndices = useMemo(() => {
    const set = new Set<number>()
    for (const group of processed.duplicateGroups) {
      for (const dup of group.duplicateRecords) {
        set.add(dup.rawIndex)
      }
    }
    return set
  }, [processed.duplicateGroups])

  const supersededIds = useMemo(() => {
    const map = new Map<string, string>()
    for (const pair of processed.revisedFilingPairs) {
      for (const sup of pair.superseded) {
        map.set(sup.id, pair.preferred.id)
      }
    }
    return map
  }, [processed.revisedFilingPairs])

  const formOptions = useMemo(() => {
    return Array.from(new Set(processed.normalizedFilings.map((f) => f.form))).sort()
  }, [processed.normalizedFilings])

  const fyOptions = useMemo(() => {
    return Array.from(
      new Set(
        processed.normalizedFilings
          .map((f) => f.financialYear)
          .filter((fy): fy is string => fy !== null)
      )
    ).sort()
  }, [processed.normalizedFilings])

  const filteredFilings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return processed.normalizedFilings.filter((filing) => {
      if (selectedForm !== 'ALL' && filing.form !== selectedForm) return false
      if (selectedFy === 'NONE' && filing.financialYear !== null) return false
      if (selectedFy !== 'ALL' && selectedFy !== 'NONE' && filing.financialYear !== selectedFy) {
        return false
      }
      if (!q) return true

      const meta = getFilingNotes(filing, duplicateRawIndices, supersededIds)
      return (
        filing.id.toLowerCase().includes(q) ||
        filing.form.toLowerCase().includes(q) ||
        filing.filedOriginal.toLowerCase().includes(q) ||
        (filing.financialYear?.toLowerCase().includes(q) ?? false) ||
        meta.notes.toLowerCase().includes(q)
      )
    })
  }, [
    processed.normalizedFilings,
    searchQuery,
    selectedForm,
    selectedFy,
    duplicateRawIndices,
    supersededIds,
  ])

  return (
    <section id="explorer" className="scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Source Audit Trail
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Filter className="w-5 h-5 text-[#17243A]" />
            <h2 className="text-2xl font-semibold tracking-tight text-[#17243A]">
              Filing Explorer
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-[#475569]">
            Search and filter all {processed.originalRecordCount} original filing records. Click any
            row to inspect its raw JSON alongside normalized values.
          </p>
        </div>

        {onLoadCustomJson && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {isCustomDataset && onResetDataset && (
              <button
                type="button"
                onClick={onResetDataset}
                className="btn-smooth inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7EAF0] bg-white text-xs font-medium text-[#17243A] hover:bg-[#F8F9FB]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setJsonParseError(null)
                setShowJsonModal(true)
              }}
              className="btn-smooth inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#17243A] text-white text-xs font-medium hover:bg-[#233654]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Test Custom JSON</span>
            </button>
          </div>
        )}
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white border border-[#E7EAF0] rounded-xl p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="filing-search"
            name="filing-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID (e.g. S1081), form, director, or notes..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] text-[#17243A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#17243A]/20 focus:border-[#17243A]"
          />
        </div>

        <select
          id="filing-form-filter"
          name="filing-form-filter"
          value={selectedForm}
          onChange={(e) => setSelectedForm(e.target.value)}
          aria-label="Filter by filing type"
          className="px-3 py-2 text-sm rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] text-[#17243A] focus:outline-none focus:border-[#17243A]"
        >
          <option value="ALL">All Filing Types</option>
          {formOptions.map((form) => (
            <option key={form} value={form}>
              {form}
            </option>
          ))}
        </select>

        <select
          id="filing-fy-filter"
          name="filing-fy-filter"
          value={selectedFy}
          onChange={(e) => setSelectedFy(e.target.value)}
          aria-label="Filter by financial year"
          className="px-3 py-2 text-sm rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] text-[#17243A] focus:outline-none focus:border-[#17243A]"
        >
          <option value="ALL">All Financial Years</option>
          <option value="NONE">Event Filings (No FY)</option>
          {fyOptions.map((fy) => (
            <option key={fy} value={fy}>
              FY {fy}
            </option>
          ))}
        </select>
      </div>

      {/* Filings Table */}
      <div className="bg-white border border-[#E7EAF0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-[#E7EAF0] text-xs font-semibold text-[#475569]">
                <th className="py-3 px-4">Filing ID</th>
                <th className="py-3 px-4">Form Type</th>
                <th className="py-3 px-4">Filed Date</th>
                <th className="py-3 px-4">Financial Year</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAF0]">
              {filteredFilings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-sm text-[#64748B]">
                    No filings match the current search or filter criteria.
                  </td>
                </tr>
              ) : (
                filteredFilings.map((filing) => {
                  const meta = getFilingNotes(filing, duplicateRawIndices, supersededIds)
                  return (
                    <tr
                      key={`${filing.id}-${filing.rawIndex}`}
                      onClick={() => setInspectedFiling(filing)}
                      className="hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono-code font-medium text-[#17243A] whitespace-nowrap">
                        {filing.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#17243A] whitespace-nowrap">
                        {filing.form}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#334155] whitespace-nowrap">
                        {filing.filedIso ?? filing.filedOriginal}
                        {filing.dateFormat === 'dmy' && (
                          <span className="ml-1.5 text-[11px] text-[#64748B]">
                            (raw: {filing.filedOriginal})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#334155] whitespace-nowrap">
                        {filing.financialYear ? `FY ${filing.financialYear}` : '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${meta.statusStyle}`}
                        >
                          {meta.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#475569] max-w-xs truncate">
                        {meta.notes}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setInspectedFiling(filing)
                          }}
                          className="btn-smooth inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E7EAF0] bg-white text-xs font-medium text-[#17243A] hover:bg-[#F1F5F9]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Raw & Normalized Inspector Modal */}
      {inspectedFiling && (
        <div
          className="fixed inset-0 z-50 bg-[#17243A]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectedFiling(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspector-title"
        >
          <div
            className="bg-white border border-[#E7EAF0] rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E7EAF0] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Source Filing Inspector
                </p>
                <h3 id="inspector-title" className="text-base font-semibold text-[#17243A]">
                  <span className="font-mono-code">{inspectedFiling.id}</span> ·{' '}
                  {inspectedFiling.form}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedFiling(null)}
                className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F8F9FB] hover:text-[#17243A]"
                aria-label="Close inspector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] p-3">
                  <p className="text-[#64748B]">Normalized Date</p>
                  <p className="mt-0.5 font-mono-code font-semibold text-[#17243A]">
                    {inspectedFiling.filedIso ?? 'Invalid'}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] p-3">
                  <p className="text-[#64748B]">Original Date String</p>
                  <p className="mt-0.5 font-mono-code font-semibold text-[#17243A]">
                    {inspectedFiling.filedOriginal}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#17243A] mb-2">
                  Preserved Raw JSON Record (Index #{inspectedFiling.rawIndex})
                </p>
                <pre className="font-mono-code text-xs bg-[#17243A] text-[#F8F9FB] rounded-xl p-4 overflow-x-auto leading-relaxed">
                  {JSON.stringify(inspectedFiling.raw, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom JSON Dataset Tester Modal */}
      {showJsonModal && (
        <div
          className="fixed inset-0 z-50 bg-[#17243A]/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowJsonModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-json-title"
        >
          <div
            className="bg-white border border-[#E7EAF0] rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E7EAF0] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Local Validation Sandbox
                </p>
                <h3 id="custom-json-title" className="text-base font-semibold text-[#17243A]">
                  Paste Custom Company Filings JSON
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowJsonModal(false)}
                className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F8F9FB] hover:text-[#17243A]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <textarea
                id="custom-json-textarea"
                name="custom-json-textarea"
                rows={10}
                value={jsonInputText}
                onChange={(e) => setJsonInputText(e.target.value)}
                placeholder={'{\n  "company": "Example Pvt Ltd",\n  "filings": []\n}'}
                className="w-full font-mono-code text-xs rounded-xl border border-[#E7EAF0] bg-[#F8F9FB] text-[#17243A] p-3 focus:outline-none focus:ring-2 focus:ring-[#17243A]/20 focus:border-[#17243A]"
              />

              {jsonParseError && (
                <p className="text-xs text-[#D14B4B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                  {jsonParseError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowJsonModal(false)}
                  className="btn-smooth px-4 py-2 rounded-lg border border-[#E7EAF0] bg-white text-xs font-medium text-[#334155] hover:bg-[#F8F9FB]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyCustomJson}
                  className="btn-smooth px-4 py-2 rounded-lg bg-[#17243A] text-white text-xs font-medium hover:bg-[#233654]"
                >
                  Process & Inspect
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
