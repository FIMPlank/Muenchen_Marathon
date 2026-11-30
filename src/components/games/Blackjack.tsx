import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import {
  RESHUFFLE_AT,
  dealerPeeks,
  dealerShouldHit,
  handValue,
  isBlackjack,
  makeShoe,
  settle,
  type Card,
  type Outcome,
} from '../../lib/games/core'
import { haptic, prefersReducedMotion, useWallet } from './wallet'
import { StakePicker } from './StakePicker'
import { PlayingCard } from './PlayingCard'
import { Confetti } from './Confetti'

type Phase = 'bet' | 'player' | 'dealer' | 'done'
interface Stats {
  w: number
  l: number
  p: number
}
const STATS_KEY = 'cmm.games.bj.stats'
const loadStats = (): Stats => {
  try {
    const v = JSON.parse(localStorage.getItem(STATS_KEY) ?? 'null')
    return v && typeof v.w === 'number' ? v : { w: 0, l: 0, p: 0 }
  } catch {
    return { w: 0, l: 0, p: 0 }
  }
}

function Hand({ label, cards, hideHole, total, soft, testId }: { label: string; cards: Card[]; hideHole?: boolean; total: string; soft?: boolean; testId: string }) {
  const t = useT()
  return (
    <div data-testid={testId}>
      <div className="mb-3 flex items-center gap-3">
        <span className="eyebrow">{label}</span>
        {cards.length > 0 && (
          <span className="numeral rounded-full bg-paper/[0.08] px-3 py-1.5 text-[1.05rem] tnum">
            {total}
            {soft && !hideHole && <span className="ml-1.5 font-serif text-[0.85rem] font-normal tracking-normal text-muted">{t('gamesSoft')}</span>}
          </span>
        )}
      </div>
      <div className="flex min-h-[96px] items-center sm:min-h-[118px] lg:min-h-[132px]">
        {cards.map((c, i) => (
          <div key={c.id} className={i ? '-ml-6 sm:-ml-7 lg:-ml-6' : ''}>
            <PlayingCard card={c} hidden={hideHole && i === 1} index={i} />
          </div>
        ))}
        {cards.length === 0 && <div className="h-[96px] w-[68px] rounded-[12px] border border-dashed border-paper/15 sm:h-[118px] sm:w-[84px] lg:h-[132px] lg:w-[94px]" />}
      </div>
    </div>
  )
}

export function Blackjack() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const { balance, take, add } = useWallet()
  const shoe = useRef<Card[]>(makeShoe())
  const [bet, setBet] = useState(10)
  const [stake, setStake] = useState(0) // stake in play (doubles on double-down)
  const [phase, setPhase] = useState<Phase>('bet')
  const [player, setPlayer] = useState<Card[]>([])
  const [dealer, setDealer] = useState<Card[]>([])
  const [holeHidden, setHoleHidden] = useState(true)
  const [result, setResult] = useState<{ outcome: Outcome; delta: number } | null>(null)
  const [stats, setStats] = useState<Stats>(loadStats)
  const [burst, setBurst] = useState(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])
  useEffect(() => {
    if (bet > balance && (phase === 'bet' || phase === 'done')) setBet(balance >= 5 ? 5 : 0)
  }, [balance, bet, phase])

  const draw = (): Card => {
    if (shoe.current.length === 0) shoe.current = makeShoe()
    return shoe.current.pop() as Card
  }
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, prefersReducedMotion() ? 0 : ms))
  }

  function finish(p: Card[], d: Card[], amount: number) {
    const { outcome, payout } = settle(p, d, amount)
    if (payout) add(payout)
    const delta = payout - amount
    setResult({ outcome, delta })
    setHoleHidden(false)
    setPhase('done')
    const next = { ...stats }
    if (outcome === 'win' || outcome === 'blackjack') next.w++
    else if (outcome === 'push') next.p++
    else next.l++
    setStats(next)
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
    if (outcome === 'win' || outcome === 'blackjack') {
      setBurst((b) => b + 1)
      haptic([30, 40, 30])
    } else if (outcome !== 'push') haptic(90)
  }

  function deal() {
    if (bet <= 0 || !take(bet)) {
      toast(t('gamesNotEnough'), 'error')
      return
    }
    if (shoe.current.length < RESHUFFLE_AT) shoe.current = makeShoe()
    const p = [draw()]
    const d = [draw()]
    p.push(draw())
    d.push(draw())
    setStake(bet)
    setPlayer(p)
    setDealer(d)
    setHoleHidden(true)
    setResult(null)
    setPhase('player')
    haptic(12)
    if (isBlackjack(p) || (dealerPeeks(d[0]) && isBlackjack(d))) later(() => finish(p, d, bet), 900)
  }

  function runDealer(p: Card[], amount: number) {
    setPhase('dealer')
    setHoleHidden(false)
    let d = dealer.slice()
    const step = () => {
      if (dealerShouldHit(d)) {
        d = [...d, draw()]
        setDealer(d)
        later(step, 620)
      } else later(() => finish(p, d, amount), 420)
    }
    later(step, 650)
  }

  function hit() {
    if (phase !== 'player') return
    const p = [...player, draw()]
    setPlayer(p)
    haptic(8)
    const v = handValue(p).total
    if (v > 21) later(() => finish(p, dealer, stake), 500)
    else if (v === 21) runDealer(p, stake)
  }
  function stand() {
    if (phase !== 'player') return
    runDealer(player, stake)
  }
  const canDouble = phase === 'player' && player.length === 2 && balance >= stake
  function double() {
    if (!canDouble || !take(stake)) return
    const amount = stake * 2
    setStake(amount)
    const p = [...player, draw()]
    setPlayer(p)
    haptic(12)
    if (handValue(p).total > 21) later(() => finish(p, dealer, amount), 500)
    else runDealer(p, amount)
  }

  const pv = handValue(player)
  const dv = handValue(holeHidden ? dealer.slice(0, 1) : dealer)
  const label: Record<Outcome, string> = {
    blackjack: t('gamesBlackjackWin'),
    win: t('gamesYouWin'),
    push: t('gamesPush'),
    lose: t('gamesYouLose'),
    bust: t('gamesBust'),
  }
  const tone = (o: Outcome) => (o === 'blackjack' ? 'text-gold-400' : o === 'win' ? 'text-sky-400' : o === 'push' ? 'text-paper' : 'text-race-400')

  return (
    <div className="grid gap-6 @xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] @xl:gap-8">
      {/* table */}
      <div className="relative overflow-hidden rounded-[1.5rem] border border-paper/[0.08] bg-[radial-gradient(120%_90%_at_50%_0%,#13304f_0%,#0b1a2c_45%,#070c14_100%)] p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-rauten opacity-60" aria-hidden />
        <div className="relative space-y-7">
          <Hand label={t('gamesDealer')} cards={dealer} hideHole={holeHidden} total={dealer.length ? String(dv.total) : ''} soft={dv.soft} testId="bj-dealer-hand" />
          <div className="flex items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-paper/10" />
            <span className="hidden truncate font-condensed text-[0.6rem] tracking-[0.22em] text-paper/45 @md:inline">{t('gamesBjRules')}</span>
            <span className="h-px flex-1 bg-paper/10" />
          </div>
          <Hand label={t('gamesYou')} cards={player} total={player.length ? String(pv.total) : ''} soft={pv.soft} testId="bj-player-hand" />
        </div>
        <div className="relative mt-6 flex min-h-[64px] items-center justify-between gap-3" aria-live="polite">
          {result ? (
            <div className="animate-pop">
              <div className={`font-display text-[clamp(1.7rem,5.5vw,2.4rem)] ${tone(result.outcome)}`}>{label[result.outcome]}</div>
              <div className="numeral mt-1.5 text-[1.1rem] text-paper-dim">
                {result.delta > 0 ? `+${result.delta}` : result.delta < 0 ? `−${Math.abs(result.delta)}` : '±0'} Taler
              </div>
            </div>
          ) : phase === 'bet' ? (
            <div className="font-serif text-[1.15rem] text-paper-dim">{t('gamesBlackjackDesc')}</div>
          ) : (
            <div className="numeral text-[1.1rem] text-paper-dim">
              {t('gamesStake')} · {stake}
            </div>
          )}
        </div>
        <Confetti burst={burst} />
      </div>

      {/* controls */}
      <div className="space-y-5">
        {phase === 'player' || phase === 'dealer' ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" data-testid="bj-hit" onClick={hit} disabled={phase !== 'player'} className="btn-paper !min-h-16">
              {t('gamesHit')}
            </button>
            <button type="button" data-testid="bj-stand" onClick={stand} disabled={phase !== 'player'} className="btn-primary !min-h-16">
              {t('gamesStand')}
            </button>
            <button type="button" data-testid="bj-double" onClick={double} disabled={!canDouble} className="btn-outline col-span-2 !min-h-14">
              {t('gamesDouble')} · {stake * 2}
            </button>
          </div>
        ) : (
          <>
            <StakePicker value={bet} onChange={setBet} balance={balance} />
            <button type="button" data-testid="bj-deal" onClick={deal} disabled={bet <= 0 || bet > balance} className="btn-primary w-full !min-h-16 text-[1.05rem]">
              {t('gamesDeal')} · {bet}
            </button>
          </>
        )}
        <div className="grid grid-cols-3 divide-x divide-paper/10 rounded-[1.25rem] border border-paper/10">
          {(
            [
              ['w', 'text-sky-400'],
              ['l', 'text-race-400'],
              ['p', 'text-paper'],
            ] as const
          ).map(([k, c]) => (
            <div key={k} className="px-3 py-3.5 text-center">
              <div className={`numeral text-[1.8rem] ${c}`}>{stats[k]}</div>
              <div className="eyebrow mt-1.5 !text-[0.6rem]">{t('gamesStats', { w: '', l: '', p: '' }).split('·')[k === 'w' ? 0 : k === 'l' ? 1 : 2].replace(/\s+$/, '').trim()}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
