import { useState } from 'react'
import { FileCheck2, Menu, X } from 'lucide-react'
import { REPORT_PAGES, type AppPage } from './navigation'

interface NavbarProps {
  companyName: string
  onNavigate: (page: AppPage) => void
}

export function Navbar({ companyName, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const go = (page: AppPage) => {
    setMobileOpen(false)
    onNavigate(page)
  }

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E7EAF0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => go('landing')}
          className="flex items-center gap-2.5 text-[#17243A] hover:opacity-90 transition-opacity text-left"
        >
          <span className="w-8 h-8 rounded-lg bg-[#17243A] text-white flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-semibold text-base tracking-tight text-[#17243A]">FileSure</span>
            <span className="text-[11px] text-[#64748B] font-medium hidden sm:inline">
              Filing Intelligence
            </span>
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1" aria-label="Report pages">
          {REPORT_PAGES.slice(0, 5).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className="px-3 py-1.5 rounded-md text-sm font-medium text-[#475569] hover:text-[#17243A] hover:bg-[#F1F5F9] transition-colors"
            >
              {item.shortLabel}
            </button>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <span className="text-xs font-medium text-[#475569] bg-[#F8F9FB] border border-[#E7EAF0] rounded-full px-3 py-1 truncate max-w-[220px]">
            {companyName}
          </span>
          <button
            type="button"
            onClick={() => go('overview')}
            className="btn-smooth inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg bg-[#17243A] text-white text-xs font-medium hover:bg-[#233654]"
          >
            Open Report
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg border border-[#E7EAF0] text-[#17243A] hover:bg-[#F8F9FB] transition-colors"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E7EAF0] bg-white px-4 py-3 space-y-1">
          {REPORT_PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className="w-full text-left block px-3 py-2 rounded-lg text-sm font-medium text-[#17243A] hover:bg-[#F8F9FB]"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  )
}
