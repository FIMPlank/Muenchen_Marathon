import { EVENT } from '../../lib/brand'

/**
 * Event wordmark. "compact" = one line for headers; "stacked" = hero lockup.
 * Wide heavy grotesk + race-red rule + editorial serif city line.
 */
export function Wordmark({ variant = 'compact', className = '' }: { variant?: 'compact' | 'rail' | 'stacked'; className?: string }) {
  if (variant === 'rail')
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <Mark size={40} />
        <div className="leading-none">
          <div className="font-display text-[1.02rem] leading-[0.95]">Christkindl<br />Marathon</div>
          <div className="mt-1.5 font-serif text-[0.9rem] leading-none text-muted">München · {EVENT.year}</div>
        </div>
      </div>
    )
  if (variant === 'compact')
    return (
      <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
        <Mark size={30} />
        <div className="min-w-0 leading-none">
          <div className="truncate font-display text-[0.95rem] tracking-[-0.01em]">Christkindl Marathon</div>
          <div className="mt-1 font-serif text-[0.85rem] leading-none text-muted">
            München · {EVENT.year}
          </div>
        </div>
      </div>
    )
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <Mark size={44} />
        <div className="eyebrow !text-paper-dim">
          {EVENT.city} · Advent {EVENT.year}
        </div>
      </div>
      <h1 className="mt-5 font-display text-[clamp(3.1rem,12vw,7.5rem)]">
        Christkindl
        <br />
        <span className="relative inline-block">
          Marathon
          <span className="absolute -bottom-2 left-0 h-[0.09em] w-[38%] bg-race-500" aria-hidden />
        </span>
      </h1>
    </div>
  )
}

/** Monogram: Bavarian lozenge split blue/white with a red finish dot. */
export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <rect width="40" height="40" rx="11" fill="#f3eee4" />
      <path d="M20 6 34 20 20 34 6 20Z" fill="#0a0d13" />
      <path d="M20 6 34 20 20 20Z" fill="#3e9bf7" />
      <path d="M6 20 20 34 20 20Z" fill="#3e9bf7" />
      <circle cx="31" cy="31" r="4.2" fill="#ff3d2e" stroke="#f3eee4" strokeWidth="1.6" />
    </svg>
  )
}
