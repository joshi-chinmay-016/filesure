import { BookOpen } from 'lucide-react'
import type { StoryChapter } from '../../services/insightGenerator'

interface CompanyStoryProps {
  chapters: StoryChapter[]
}

export function CompanyStory({ chapters }: CompanyStoryProps) {
  return (
    <section id="story" className="scroll-mt-20">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Section 02 · Business Narrative
        </p>
        <div className="mt-1 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#17243A]" />
          <h2 className="text-2xl font-semibold tracking-tight text-[#17243A]">
            The Company Story
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-[#475569]">
          A chronological narrative separating directly stated facts, calculated insights, and
          unanswered gaps.
        </p>
      </div>

      <div className="space-y-4">
        {chapters.map((chapter) => (
          <article
            key={chapter.id}
            className="card-elevate bg-white border border-[#E7EAF0] rounded-xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-[#17243A] text-white text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                  {chapter.chapterNumber}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#17243A]">{chapter.title}</h3>
                  <p className="text-xs text-[#64748B] font-medium">{chapter.period}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {chapter.sourceFilingIds.map((id) => (
                  <span
                    key={id}
                    className="font-mono-code text-[11px] font-medium px-2 py-0.5 rounded bg-[#F8F9FB] border border-[#E7EAF0] text-[#334155]"
                  >
                    {id}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#16845B] mb-1">
                  Fact (From Filings)
                </p>
                <p className="text-sm text-[#17243A] leading-relaxed">{chapter.factSummary}</p>
              </div>

              <div className="rounded-lg bg-[#F8F9FB] border border-[#E7EAF0] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#17243A] mb-1">
                  Insight (Calculated)
                </p>
                <p className="text-sm text-[#334155] leading-relaxed">{chapter.insightSummary}</p>
              </div>
            </div>

            {chapter.unknownNote && (
              <div className="mt-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs text-[#92400E]">
                <span className="font-semibold">Unknown: </span>
                {chapter.unknownNote}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
