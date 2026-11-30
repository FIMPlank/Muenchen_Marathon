import type { Card } from '../../lib/games/core'
import { useT } from '../../i18n'

const SUIT: Record<Card['suit'], string> = { S: '♠', H: '♥', D: '♦', C: '♣' }
const NAME: Record<Card['suit'], string> = { S: 'Pik', H: 'Herz', D: 'Karo', C: 'Kreuz' }
const RED = (s: Card['suit']) => s === 'H' || s === 'D'
const COURT: Partial<Record<Card['rank'], string>> = { J: 'B', Q: 'D', K: 'K', A: 'A' }

/** Paper playing card with a 3D flip for the dealer's hole card and a deal-in animation. */
export function PlayingCard({ card, hidden = false, index = 0 }: { card: Card; hidden?: boolean; index?: number }) {
  const t = useT()
  const red = RED(card.suit)
  const s = SUIT[card.suit]
  const shown = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K' ? COURT[card.rank] : card.rank
  return (
    <div
      className="g-card g-deal relative h-[96px] w-[68px] shrink-0 sm:h-[118px] sm:w-[84px] lg:h-[132px] lg:w-[94px]"
      style={{ ['--i' as string]: index }}
      role="img"
      aria-label={hidden ? t('gamesHiddenCard') : `${NAME[card.suit]} ${card.rank}`}
    >
      <div className={`g-card-inner ${hidden ? 'is-hidden' : ''}`}>
        {/* face */}
        <div className={`g-card-face flex flex-col justify-between rounded-[12px] bg-paper p-1.5 shadow-[0_14px_26px_-14px_rgba(0,0,0,.95)] sm:p-2 ${red ? 'text-race-500' : 'text-ink-950'}`}>
          <div className="flex flex-col items-start leading-none">
            <span className="font-condensed text-[1rem] !tracking-[0] sm:text-[1.2rem]">{shown}</span>
            <span className="text-[0.85rem] sm:text-[1rem]">{s}</span>
          </div>
          <div className={`text-center leading-none ${card.rank === 'J' || card.rank === 'Q' || card.rank === 'K' ? 'font-display text-[1.7rem] sm:text-[2.1rem]' : 'text-[1.9rem] sm:text-[2.4rem]'}`}>
            {card.rank === 'J' || card.rank === 'Q' || card.rank === 'K' ? shown : s}
          </div>
          <div className="flex rotate-180 flex-col items-start leading-none">
            <span className="font-condensed text-[1rem] !tracking-[0] sm:text-[1.2rem]">{shown}</span>
            <span className="text-[0.85rem] sm:text-[1rem]">{s}</span>
          </div>
        </div>
        {/* back */}
        <div className="g-card-face g-card-back flex items-center justify-center overflow-hidden rounded-[12px] border-[3px] border-paper bg-ink-800 bg-rauten shadow-[0_14px_26px_-14px_rgba(0,0,0,.95)]">
          <div className="absolute inset-1.5 rounded-[8px] border border-sky-400/30" />
          <svg viewBox="0 0 40 40" className="w-[42%]" aria-hidden>
            <path d="M20 4 36 20 20 36 4 20Z" fill="#f3eee4" />
            <path d="M20 4 36 20 20 20Z" fill="#3e9bf7" />
            <path d="M4 20 20 36 20 20Z" fill="#3e9bf7" />
            <circle cx="31" cy="31" r="3.6" fill="#ff3d2e" />
          </svg>
        </div>
      </div>
    </div>
  )
}
