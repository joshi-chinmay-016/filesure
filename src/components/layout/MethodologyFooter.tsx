import { Scale } from 'lucide-react'

export function MethodologyFooter() {
  return (
    <footer id="methodology" className="border-t border-[#E7EAF0] bg-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center gap-2 mb-6">
          <Scale className="w-5 h-5 text-[#17243A]" />
          <h2 className="text-lg font-semibold text-[#17243A]">
            Methodology & Professional Disclaimer
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs sm:text-sm text-[#475569] leading-relaxed">
          <div>
            <h3 className="font-semibold text-[#17243A] mb-1">Deduplication & Revisions</h3>
            <p>
              Records sharing an identical filing ID (such as <span className="font-mono-code">S1081</span>)
              are deduplicated to one canonical entry while preserving all raw records. Revised
              accounts (<span className="font-mono-code">S1171</span>) are selected only when an
              explicit revision note is present.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#17243A] mb-1">Units & Missing Periods</h3>
            <p>
              Rupees, lakhs, and crores are normalized into INR prior to any growth or margin
              calculation. Missing financial years (such as FY 2020–21) are represented as{' '}
              <span className="font-mono-code">null</span> gaps and are never treated as zero.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#17243A] mb-1">Anomaly Detection & Scope</h3>
            <p>
              Deterministic rules flag revenue swings exceeding -50% or +100%, margin shifts of 10+
              percentage points, profit/loss reversals, and chronological loan inconsistencies.
              Flags require verification and do not imply fraud or legal status.
            </p>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#E7EAF0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>
            <span className="font-semibold text-[#17243A]">Disclaimer:</span> FileSure provides
            structured insights strictly from the supplied JSON records and does not replace
            independent legal, accounting, or statutory audit verification.
          </p>
          <p className="shrink-0 font-medium text-[#475569]">
            FileSure · Local Deterministic Engine
          </p>
        </div>
      </div>
    </footer>
  )
}
