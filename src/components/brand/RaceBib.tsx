import type { Profile } from '../../lib/backend/types'
import { EVENT, formatBib } from '../../lib/brand'
import { useApp } from '../../store/appStore'

/**
 * Paper race bib: safety-pin holes, event strip, giant start number, name.
 * size "sm" for lists/rail, "lg" for hero/profile.
 */
export function RaceBib({ profile, bib, size = 'lg', className = '' }: { profile: Pick<Profile, 'display_name' | 'emoji' | 'color'>; bib?: number; size?: 'sm' | 'lg'; className?: string }) {
  const lg = size === 'lg'
  const muc = useApp((s) => s.edition) === 'muenchen'
  return (
    <div
      className={`relative overflow-hidden surface-paper ${lg ? 'p-5 pt-4' : 'p-3 pt-2.5'} shadow-[0_24px_50px_-24px_var(--shadow-deep)] ${className}`}
      style={{ borderRadius: lg ? 22 : 14 }}
    >
      {/* pin holes */}
      {[
        ['left', 'top'],
        ['right', 'top'],
        ['left', 'bottom'],
        ['right', 'bottom'],
      ].map(([h, v]) => (
        <span
          key={h + v}
          aria-hidden
          className="absolute rounded-full bg-ink-900/85 ring-1 ring-black/10"
          style={{ [h]: lg ? 12 : 7, [v]: lg ? 12 : 7, width: lg ? 9 : 6, height: lg ? 9 : 6 }}
        />
      ))}
      <div className={`flex items-center justify-between ${lg ? 'px-4' : 'px-2.5'}`}>
        <span className={`font-condensed ${lg ? 'text-[0.68rem]' : 'text-[0.5rem]'} tracking-[0.18em] text-ink-700`}>
          {muc ? `München Marathon · ${EVENT.year}` : `${EVENT.name} · ${EVENT.city} ${EVENT.year}`}
        </span>
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: profile.color }} />
      </div>
      <div className={`mt-1 flex h-1.5 overflow-hidden rounded-full ${lg ? 'mx-4' : 'mx-2.5 !h-1'}`} aria-hidden>
        <span className="flex-1 bg-sky-500" />
        <span className="flex-1 bg-race-500" />
      </div>
      <div className={`flex items-end justify-between gap-3 ${lg ? 'mt-3 px-1' : 'mt-1.5 px-0.5'}`}>
        <div className={`numeral text-ink-950 ${lg ? 'text-[5.2rem]' : 'text-[2.4rem]'}`}>{formatBib(bib)}</div>
        <div className={`${lg ? 'mb-2 text-[2.6rem]' : 'mb-0.5 text-2xl'} leading-none`} aria-hidden>
          {profile.emoji}
        </div>
      </div>
      <div className={`truncate font-display text-ink-950 ${lg ? 'mt-2 px-1 text-[1.35rem]' : 'mt-1 px-0.5 text-[0.78rem]'}`}>{profile.display_name}</div>
    </div>
  )
}
