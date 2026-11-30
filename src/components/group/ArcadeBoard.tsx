import { useT } from '../../i18n'
import { Avatar } from '../Avatar'
import { KrampusBadge } from '../krampus/KrampusBadge'
import { initials } from '../cards/palette'
import type { Ranked } from './Podium'
import '../cards/cards.css'

const ord = (n: number) => (n === 1 ? '1ST' : n === 2 ? '2ND' : n === 3 ? '3RD' : `${n}TH`)

const TROPHY = {
  1: { c: '#ffd24a', d: '#b8831c' },
  2: { c: '#d5dbe6', d: '#8a93a6' },
  3: { c: '#d9935a', d: '#8f5a2c' },
} as const

function Trophy({ rank, size }: { rank: 1 | 2 | 3; size: number }) {
  const { c, d } = TROPHY[rank]
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
      <rect x="4" y="1" width="8" height="1" fill={c} />
      <rect x="3" y="2" width="10" height="5" fill={c} />
      <rect x="4" y="7" width="8" height="2" fill={c} />
      <rect x="2" y="2" width="1" height="3" fill={d} />
      <rect x="13" y="2" width="1" height="3" fill={d} />
      <rect x="1" y="3" width="1" height="2" fill={d} />
      <rect x="14" y="3" width="1" height="2" fill={d} />
      <rect x="4" y="2" width="2" height="4" fill="#fff" fillOpacity="0.5" />
      <rect x="7" y="9" width="2" height="3" fill={d} />
      <rect x="5" y="12" width="6" height="2" fill={c} />
      <rect x="4" y="14" width="8" height="2" fill={d} />
      <rect x="7" y="4" width="2" height="2" fill={d} />
    </svg>
  )
}

/** Pixel trophies instead of the podium: top three as arcade initials. */
export function PixelTrophies({ ranked, meId }: { ranked: Ranked[]; meId?: string }) {
  const t = useT()
  const top = ranked.filter((r) => r.rank <= 3).slice(0, 3)
  // visual order 2 · 1 · 3
  const order = [top.find((r) => r.rank === 2), top.find((r) => r.rank === 1), top.find((r) => r.rank === 3)].filter(Boolean) as Ranked[]
  return (
    <div className="fb fb-trophies fb-panel p-4" data-testid="fieber-trophies">
      {order.map((r) => (
        <div key={r.p.id} className="fb-trophy" data-r={r.rank} style={{ paddingBottom: r.rank === 1 ? '1.2rem' : r.rank === 2 ? '0.6rem' : 0 }}>
          <Trophy rank={Math.min(3, r.rank) as 1 | 2 | 3} size={r.rank === 1 ? 84 : 60} />
          <div className="font-display text-[1.25rem] tracking-[0.1em] text-white" style={{ textShadow: '2px 2px 0 #ff4f8b' }}>{initials(r.p.display_name)}</div>
          <div className="font-condensed text-[0.66rem] tracking-[0.14em] text-[#f4ead2]/80">{ord(r.rank)}{r.p.id === meId ? ` · ${t('you')}` : ''}</div>
        </div>
      ))}
    </div>
  )
}

/** Arcade HIGH SCORE table (keeps data-testid="leaderboard" and the "x Pkt." text). */
export function ArcadeBoard({ ranked, meId, krampusId }: { ranked: Ranked[]; meId?: string; krampusId?: string | null }) {
  const t = useT()
  const lead = ranked[0]
  const newHigh = !!lead && lead.s.points > 0
  return (
    <div className="fb fb-arcade" data-testid="leaderboard">
      <div className="mb-3 text-center font-display text-[1.25rem] tracking-[0.2em] text-[#7cf2c8]">{t('fieberHighScore')}</div>
      {newHigh && (
        <div className="fb-newhigh font-display" data-testid="fieber-newhigh">
          ★ {t('fieberNewHigh')} · {initials(lead.p.display_name)} ★
        </div>
      )}
      <div>
        {ranked.map((r) => {
          const isMe = r.p.id === meId
          return (
            <div key={r.p.id} className="fb-row" data-rank={r.rank} data-me={isMe}>
              <span className="fb-rank font-display">{ord(r.rank)}</span>
              <span className="fb-init font-display">{initials(r.p.display_name)}</span>
              <span className="flex min-w-0 items-center gap-2">
                <Avatar profile={r.p} size={28} ring={isMe} />
                <span className="min-w-0 truncate font-condensed text-[0.9rem] tracking-[0.06em] text-[#f4ead2]/90">
                  {r.p.display_name}
                  {isMe && <span className="ml-2 text-[0.62rem] tracking-[0.16em] text-[#ff4f8b]">{t('you')}</span>}
                  {krampusId === r.p.id && <KrampusBadge className="ml-2 align-middle" />}
                </span>
              </span>
              <span className="fb-sc font-display">{t('points', { n: r.s.points })}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
