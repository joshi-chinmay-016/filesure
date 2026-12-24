import {
  BarChart3,
  Building2,
  Clock,
  FileSearch,
  Scale,
  ShieldAlert,
} from 'lucide-react'

export type AppPage =
  | 'landing'
  | 'overview'
  | 'financials'
  | 'timeline'
  | 'findings'
  | 'explorer'
  | 'methodology'

export const REPORT_PAGES: Array<{
  id: Exclude<AppPage, 'landing'>
  label: string
  shortLabel: string
  icon: typeof Building2
}> = [
  { id: 'overview', label: 'Overview & Story', shortLabel: 'Overview', icon: Building2 },
  { id: 'financials', label: 'Financial Performance', shortLabel: 'Financials', icon: BarChart3 },
  { id: 'timeline', label: 'Timeline & Corporate', shortLabel: 'Timeline', icon: Clock },
  { id: 'findings', label: 'Important Findings', shortLabel: 'Findings', icon: ShieldAlert },
  { id: 'explorer', label: 'Filing Explorer', shortLabel: 'Explorer', icon: FileSearch },
  { id: 'methodology', label: 'Methodology', shortLabel: 'Methodology', icon: Scale },
]
