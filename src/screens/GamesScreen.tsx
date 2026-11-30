import { useState, type ReactNode } from 'react'
import { BookOpen, Cherry, Coins, Disc3, RotateCcw, Spade, type LucideIcon } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { SectionHeader } from '../components/ui/SectionHeader'
import { useWallet } from '../components/games/wallet'
import { CoinFlip } from '../components/games/CoinFlip'
import { WheelOfFortune } from '../components/games/WheelOfFortune'
import { Blackjack } from '../components/games/Blackjack'
import { SlotMachine } from '../components/games/SlotMachine'
import { VideoSlot } from '../components/games/VideoSlot'
import '../components/games/games.css'
import type { StringKey } from '../i18n/strings'

type Game = 'coin' | 'wheel' | 'blackjack' | 'slots' | 'video'
const GAMES: { id: Game; icon: LucideIcon; name: StringKey; desc: StringKey; letter: string }[] = [
  { id: 'coin', icon: Coins, name: 'gamesCoin', desc: 'gamesCoinDesc', letter: 'A' },
  { id: 'wheel', icon: Disc3, name: 'gamesWheel', desc: 'gamesWheelDesc', letter: 'B' },
  { id: 'blackjack', icon: Spade, name: 'gamesBlackjack', desc: 'gamesBlackjackDesc', letter: 'C' },
  { id: 'slots', icon: Cherry, name: 'slotsName', desc: 'slotsDesc', letter: 'D' },
  { id: 'video', icon: BookOpen, name: 'videoName', desc: 'videoDesc', letter: 'E' },
]
const LAST_KEY = 'cmm.games.last'
const loadLast = (): Game => {
  try {
    const v = localStorage.getItem(LAST_KEY)
    return v === 'wheel' || v === 'blackjack' || v === 'coin' || v === 'slots' || v === 'video' ? v : 'coin'
  } catch {
    return 'coin'
  }
}

/** Small gold Taler used next to balances. */
function TalerCoin({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-condensed text-[#5b3f0b]"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        background: 'radial-gradient(circle at 32% 26%, #fff6d6 0%, #ffe08f 22%, #f6c552 48%, #e3a72a 72%, #b8831c 100%)',
        boxShadow: 'inset 0 0 0 2px rgba(125,88,18,.5), inset 0 0 0 4px rgba(255,240,194,.5), 0 8px 18px -8px rgba(0,0,0,.8)',
      }}
    >
      ★
    </span>
  )
}

function BalanceBand() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const { balance, refill } = useWallet()
  const broke = balance < 5
  const doRefill = () => {
    refill()
    toast(t('gamesRefilled'), 'success')
  }
  return (
    <div className="surface-raised flex items-center gap-4 overflow-hidden px-5 py-4 sm:px-6">
      <TalerCoin size={46} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span data-testid="games-balance" key={balance} className="numeral animate-pop text-[2.6rem] sm:text-[3rem]">
            {balance}
          </span>
        </div>
        <div className="eyebrow mt-1.5">{t('gamesBalance')}</div>
      </div>
      {broke ? (
        <button type="button" onClick={doRefill} className="btn-primary shrink-0 !min-h-12 !px-4">
          <RotateCcw size={17} strokeWidth={2.4} />
          {t('gamesRefill')}
        </button>
      ) : (
        <button type="button" onClick={doRefill} className="icon-btn !h-12 !w-12 shrink-0" aria-label={t('gamesRefill')} title={t('gamesRefill')}>
          <RotateCcw size={18} strokeWidth={2.2} />
        </button>
      )}
    </div>
  )
}

function Stage({ game }: { game: Game }) {
  let body: ReactNode = null
  if (game === 'coin') body = <CoinFlip />
  if (game === 'wheel') body = <WheelOfFortune />
  if (game === 'blackjack') body = <Blackjack />
  if (game === 'slots') body = <SlotMachine />
  if (game === 'video') body = <VideoSlot />
  return (
    <div key={game} className="@container surface-raised animate-fade-in p-5 sm:p-7 lg:p-9">
      {body}
    </div>
  )
}

export function GamesScreen() {
  const t = useT()
  const [game, setGame] = useState<Game>(loadLast)
  const pick = (g: Game) => {
    setGame(g)
    navigator.vibrate?.(8)
    try {
      localStorage.setItem(LAST_KEY, g)
    } catch {
      /* ignore */
    }
  }
  const current = GAMES.find((g) => g.id === game)!

  return (
    <section data-testid="games-screen" className="space-y-6 px-4 pb-10 pt-2 md:px-2 md:pt-0 lg:space-y-8">
      <SectionHeader as="h1" index="05" kicker={t('gamesKicker')} title={t('gamesTitle')} lead={t('gamesLead')} className="stagger" />

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start xl:grid-cols-[320px_minmax(0,1fr)] xl:gap-8">
        {/* left: balance + picker (sticky on desktop) */}
        <div className="space-y-4 lg:sticky lg:top-[var(--chrome-top)]">
          <div className="stagger" style={{ ['--i' as string]: 1 }}>
            <BalanceBand />
          </div>
          <div className="eyebrow hidden lg:block lg:pt-2">{t('gamesPickGame')}</div>
          <div className="stagger grid grid-cols-5 gap-1.5 sm:gap-2 lg:grid-cols-1 lg:gap-2.5" style={{ ['--i' as string]: 2 }} role="tablist" aria-label={t('gamesPickGame')}>
            {GAMES.map((g) => {
              const on = game === g.id
              const Icon = g.icon
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  data-testid={`game-tab-${g.id}`}
                  onClick={() => pick(g.id)}
                  className={`pressable group relative flex min-h-[92px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[1.25rem] border px-1 py-3 sm:px-2 text-center lg:min-h-0 lg:flex-row lg:items-center lg:justify-start lg:gap-4 lg:px-5 lg:py-4 lg:text-left ${
                    on ? 'border-paper bg-paper text-ink-950' : 'border-paper/10 bg-ink-850 text-paper hover:border-paper/30'
                  }`}
                >
                  <span className={`hidden numeral text-[0.8rem] lg:block ${on ? 'text-race-600' : 'text-faint'}`}>{g.letter}</span>
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${on ? 'bg-ink-950 text-paper' : 'bg-paper/[0.06] text-paper'}`}>
                    <Icon size={22} strokeWidth={2} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-condensed text-[0.64rem] leading-tight tracking-[0.03em] sm:text-[0.82rem] sm:tracking-[0.08em] lg:text-[0.98rem]">{t(g.name)}</span>
                    <span className={`mt-1 hidden font-serif text-[0.98rem] leading-snug lg:block ${on ? 'text-ink-700' : 'text-muted'}`}>{t(g.desc)}</span>
                  </span>
                  {on && <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-t-full bg-race-500 lg:inset-x-auto lg:bottom-auto lg:left-0 lg:top-1/2 lg:h-8 lg:w-[3px] lg:-translate-y-1/2 lg:rounded-r-full lg:rounded-t-none" aria-hidden />}
                </button>
              )
            })}
          </div>
        </div>

        {/* right: game stage */}
        <div className="stagger min-w-0" style={{ ['--i' as string]: 3 }}>
          <div className="mb-4 flex items-end justify-between gap-3 px-1">
            <div>
              <div className="eyebrow !text-race-400">
                {current.letter} · {t(current.name)}
              </div>
              <div className="mt-2 font-serif text-[1.15rem] text-paper-dim lg:hidden">{t(current.desc)}</div>
            </div>
          </div>
          <Stage game={game} />
        </div>
      </div>
    </section>
  )
}
