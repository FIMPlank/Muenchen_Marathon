import { Crown } from 'lucide-react'
import { useT } from '../../i18n'
import type { Profile } from '../../lib/backend/types'
import type { scoreFor } from '../../store/appStore'
import { PodiumBib } from './PodiumBib'

export type Ranked = { p: Profile; s: ReturnType<typeof scoreFor>; rank: number }

const MEDAL = {
  1: { disc: 'bg-gold-400 text-ink-950', plinth: 'from-gold-400/30', h: 'h-28 sm:h-32', text: 'text-gold-400' },
  2: { disc: 'bg-paper-dim text-ink-950', plinth: 'from-paper-dim/20', h: 'h-20 sm:h-24', text: 'text-paper-dim' },
  3: { disc: 'bg-[#c98a4e] text-ink-950', plinth: 'from-[#c98a4e]/25', h: 'h-14 sm:h-16', text: 'text-[#d9a273]' },
} as const

/** Podium 2 · 1 · 3 with race bibs on medal plinths. */
export function Podium({ ranked, bibs, meId }: { ranked: Ranked[]; bibs: Record<string, number>; meId?: string }) {
  const top = ranked.slice(0, 3)
  const order = top.length === 3 ? [top[1], top[0], top[2]] : top.length === 2 ? [top[1], top[0]] : top
  return (
    <div className="mx-auto flex max-w-[560px] items-end justify-center gap-2.5 sm:gap-4">
      {order.map((r, i) => (
        <Spot key={r.p.id} r={r} bib={bibs[r.p.id]} isMe={r.p.id === meId} i={i} />
      ))}
    </div>
  )
}

function Spot({ r, bib, isMe, i }: { r: Ranked; bib?: number; isMe: boolean; i: number }) {
  const t = useT()
  const m = MEDAL[(Math.min(r.rank, 3) as 1 | 2 | 3)]
  const first = r.rank === 1
  return (
    <div className="stagger flex min-w-0 flex-1 basis-0 flex-col items-center" style={{ ['--i' as string]: 2 + i, maxWidth: first ? 190 : 170 }}>
      <div className="relative w-full">
        {first && <Crown size={26} className="absolute -top-7 left-1/2 z-10 -translate-x-1/2 text-gold-400" fill="currentColor" strokeWidth={1.5} />}
        <div className={isMe ? 'rounded-[14px] ring-2 ring-race-500 ring-offset-2 ring-offset-ink-900' : ''}>
          <PodiumBib profile={r.p} bib={bib} first={first} />
        </div>
      </div>
      <div className={`numeral mt-3 text-[1.7rem] sm:text-[2.1rem] ${m.text}`}>
        {r.s.points}
        <span className="ml-1 font-condensed text-[0.62rem] tracking-[0.14em] text-faint">{t('points', { n: r.s.points }).replace(String(r.s.points), '').trim()}</span>
      </div>
      <div className={`mt-2 flex w-full ${m.h} items-start justify-center rounded-t-xl border-x border-t border-paper/[0.08] bg-gradient-to-b ${m.plinth} to-transparent pt-3`}>
        <span className={`flex h-9 w-9 items-center justify-center rounded-full numeral text-[1.1rem] ${m.disc}`}>{r.rank}</span>
      </div>
    </div>
  )
}
