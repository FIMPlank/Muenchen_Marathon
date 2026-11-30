import type { Profile } from '../../lib/backend/types'
import { formatBib } from '../../lib/brand'

/** Compact paper bib for the podium (scales down cleanly on narrow phones). */
export function PodiumBib({ profile, bib, first }: { profile: Pick<Profile, 'display_name' | 'emoji' | 'color'>; bib?: number; first?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-[14px] bg-paper px-2.5 pb-2.5 pt-3 text-ink-950 shadow-[0_22px_44px_-22px_rgba(0,0,0,.95)] sm:px-3.5 sm:pb-3 sm:pt-3.5">
      {(['left-1.5 top-1.5', 'right-1.5 top-1.5', 'left-1.5 bottom-1.5', 'right-1.5 bottom-1.5'] as const).map((p) => (
        <span key={p} aria-hidden className={`absolute h-1.5 w-1.5 rounded-full bg-ink-900/80 ${p}`} />
      ))}
      <div className="flex h-1 overflow-hidden rounded-full" aria-hidden>
        <span className="flex-1 bg-sky-500" />
        <span className="flex-1 bg-race-500" />
      </div>
      <div className="mt-2 flex items-end justify-between gap-1">
        <span className={`numeral ${first ? 'text-[clamp(1.7rem,8vw,2.6rem)]' : 'text-[clamp(1.45rem,6.6vw,2.2rem)]'}`}>{formatBib(bib)}</span>
        <span className="mb-0.5 text-[clamp(1rem,4.5vw,1.5rem)] leading-none" aria-hidden>
          {profile.emoji}
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: profile.color }} />
        <span className="truncate font-display text-[clamp(0.62rem,2.8vw,0.82rem)]">{profile.display_name}</span>
      </div>
    </div>
  )
}
