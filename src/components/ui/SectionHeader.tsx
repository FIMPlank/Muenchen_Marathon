import type { ReactNode } from 'react'

/**
 * Editorial section header:  01 ── KICKER
 *                            BIG DISPLAY TITLE
 *                            serif lead line
 */
export function SectionHeader({ index, kicker, title, lead, right, className = '', as = 'h2' }: { index?: string; kicker?: ReactNode; title: ReactNode; lead?: ReactNode; right?: ReactNode; className?: string; as?: 'h1' | 'h2' }) {
  const H = as
  return (
    <header className={`flex items-end gap-4 ${className}`}>
      <div className="min-w-0 flex-1">
        {(index || kicker) && (
          <div className="mb-3 flex items-center gap-3">
            {index && <span className="numeral text-[0.8rem] text-race-500">{index}</span>}
            {index && <span className="h-px w-8 bg-race-500/60" aria-hidden />}
            {kicker && <span className="eyebrow">{kicker}</span>}
          </div>
        )}
        <H className={`font-display ${as === 'h1' ? 'text-[clamp(2.3rem,calc((100vw-var(--rail-w))*0.075),4.2rem)] [overflow-wrap:anywhere] hyphens-auto' : 'text-[clamp(1.6rem,5vw,2.4rem)]'}`}>{title}</H>
        {lead && <p className="mt-3 max-w-xl font-serif text-[1.2rem] leading-snug text-paper-dim">{lead}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  )
}
