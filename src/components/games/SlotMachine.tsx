import { useEffect, useMemo, useRef, useState } from 'react'
import { Cherry } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { SLOT_SYMBOLS, SLOT_TIERS, SLOT_JACKPOT, SLOT_JACKPOT_MULT, slotPayout, spinSlots, randInt, type SlotKind, type SlotSpin, type SlotTheme } from '../../lib/games/core'
import { haptic, prefersReducedMotion, useWallet } from './wallet'
import { StakePicker } from './StakePicker'
import { Confetti } from './Confetti'
import { SlotSymbol } from './SlotSymbols'
import { MassiSprite } from '../sprites/MassiSprite'
import { LionSprite } from '../sprites/LionSprite'
import { burst } from '../fieber/PixelBurst'
import { shake } from '../fieber/ScreenShake'
import { brass, emitBz } from '../bierzelt/events'
import './slots.css'

type Mode = 'stop' | 'fast' | 'slow'
interface ReelState {
  mode: Mode
  sym: number
  key: number
}
interface Result {
  id: number
  kind: SlotKind
  net: number
  near: boolean
}
interface Hist {
  id: number
  kind: SlotKind
  sym: number
  net: number
}

const STOP_AT = [800, 1350, 1900] // normal staggered stops (ms)
const TEASE = { slowFrom: 1650, stopAt: 3500 } // third reel when the first two match

const BURST_COLORS: Record<SlotTheme, string[]> = {
  christkindl: ['#f6c552', '#fff3c4', '#ff3d2e', '#f3eee4', '#3e9bf7'],
  krampus: ['#ff3d2e', '#a3123e', '#f6c552', '#fff3c4'],
  muenchen: ['#ffc21a', '#ffe27a', '#fff6dc', '#4cc3ff', '#ff2e7a'],
  loewen: ['#5aa0e6', '#1a62b8', '#ffffff', '#c8d8e8'],
}

function shuffled8(): number[] {
  const a = [0, 1, 2, 3, 4, 5, 6, 7]
  for (let i = 7; i > 0; i--) {
    const j = randInt(i + 1)
    const x = a[i]
    a[i] = a[j]
    a[j] = x
  }
  return a
}

/** dev-only: ?slotsForce=jackpot|triple|loss|near makes the next spins land on that outcome (screenshots) */
function forcedSpin(): SlotSpin | null {
  if (!import.meta.env.DEV) return null
  let want: string | null = null
  try {
    want = new URLSearchParams(window.location.search).get('slotsForce')
  } catch {
    return null
  }
  if (!want) return null
  for (let i = 0; i < 5000; i++) {
    const s = spinSlots()
    if (want === 'near' ? s.kind === 'loss' && s.near : s.kind === want) return s
  }
  return null
}

function Bulbs({ n = 13 }: { n?: number }) {
  return (
    <div className="sl-bulbs" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ ['--i' as string]: i }} />
      ))}
    </div>
  )
}

function Reel({ i, state, strip, theme, win, tease, label }: { i: number; state: ReelState; strip: number[]; theme: SlotTheme; win: boolean; tease: boolean; label: string }) {
  const names = SLOT_SYMBOLS[theme]
  return (
    <div
      data-testid={`slots-reel-${i}`}
      data-symbol={names[state.sym]}
      data-state={state.mode}
      role="img"
      aria-label={`${label}: ${names[state.sym]}`}
      className={`sl-reel ${win ? 'sl-win' : ''} ${tease ? 'sl-tease' : ''}`}
    >
      <div className="sl-window">
        {state.mode === 'stop' ? (
          <div key={state.key} className="sl-strip sl-still sl-land" style={{ height: '100%' }}>
            <div className="sl-cell">
              <SlotSymbol theme={theme} index={state.sym} />
            </div>
          </div>
        ) : (
          <div className={`sl-strip sl-roll-${state.mode}`} style={{ height: '1600%' }}>
            {strip.concat(strip).map((s, k) => (
              <div className="sl-cell" key={k}>
                <SlotSymbol theme={theme} index={s} />
              </div>
            ))}
          </div>
        )}
        <div className="sl-glass" aria-hidden />
      </div>
    </div>
  )
}

export function SlotMachine() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const edition = useApp((s) => s.edition)
  const special = useApp((s) => s.krampusActive)
  const theme: SlotTheme = edition === 'muenchen' ? (special ? 'loewen' : 'muenchen') : special ? 'krampus' : 'christkindl'
  const pixel = theme === 'muenchen' || theme === 'loewen'
  const { balance, take, add } = useWallet()

  const [stake, setStake] = useState(10)
  const [reels, setReels] = useState<ReelState[]>([1, 4, 6].map((sym, i) => ({ mode: 'stop' as Mode, sym, key: i })))
  const [strips, setStrips] = useState<number[][]>(() => [shuffled8(), shuffled8(), shuffled8()])
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [history, setHistory] = useState<Hist[]>([])
  const [fx, setFx] = useState(0)
  const [lever, setLever] = useState(false)
  const [streak, setStreak] = useState(0)
  const [cheer, setCheer] = useState(false)
  const timers = useRef<number[]>([])
  const pending = useRef(0) // payout not yet credited (credited on unmount so a leave mid-spin never eats a win)
  const reelsRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(0)

  useEffect(
    () => () => {
      timers.current.forEach((x) => window.clearTimeout(x))
      if (pending.current > 0) useWallet.getState().add(pending.current)
    },
    [],
  )
  useEffect(() => {
    if (stake > balance && !spinning) setStake(balance >= 5 ? 5 : 0)
  }, [balance, stake, spinning])

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  const setReel = (i: number, patch: Partial<ReelState>) => setReels((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)))

  function celebrate(kind: SlotKind) {
    const big = kind === 'jackpot'
    haptic(big ? [60, 40, 60, 40, 60, 40, 240] : [40, 30, 40])
    setFx((n) => n + 1)
    setCheer(true)
    later(() => setCheer(false), big ? 3600 : 2200)
    if (pixel) {
      const r = reelsRef.current?.getBoundingClientRect()
      const x = r ? r.left + r.width / 2 : window.innerWidth / 2
      const y = r ? r.top + r.height / 2 : window.innerHeight / 2
      const colors = BURST_COLORS[theme]
      shake(big ? 700 : 320)
      burst(x, y, { count: big ? 60 : 26, colors, speed: big ? 9 : 6, life: big ? 1200 : 800 })
      if (big) {
        later(() => burst(x - 70, y, { count: 30, colors, speed: 8 }), 220)
        later(() => burst(x + 70, y, { count: 30, colors, speed: 8 }), 420)
        later(() => {
          emitBz('prost')
          brass('prost')
        }, 1700)
      }
    }
  }

  function finish(spin: SlotSpin, spent: number) {
    const payout = slotPayout(spent, spin)
    if (payout > 0) add(payout)
    pending.current = 0
    const net = payout - spent
    const id = ++idRef.current
    setResult({ id, kind: spin.kind, net, near: spin.near })
    setHistory((h) => [{ id, kind: spin.kind, sym: spin.reels[0], net }, ...h].slice(0, 10))
    setStreak((s) => (spin.kind === 'loss' ? s + 1 : 0))
    setSpinning(false)
    if (spin.kind !== 'loss') celebrate(spin.kind)
    else haptic(18)
  }

  function spin() {
    if (spinning) return
    if (stake <= 0 || !take(stake)) {
      toast(t('gamesNotEnough'), 'error')
      return
    }
    const outcome = forcedSpin() ?? spinSlots()
    const spent = stake
    pending.current = slotPayout(spent, outcome)
    setResult(null)
    setCheer(false)
    setSpinning(true)
    haptic(14)
    setStrips([shuffled8(), shuffled8(), shuffled8()])

    if (prefersReducedMotion()) {
      setReels((r) => r.map((x, i) => ({ mode: 'stop', sym: outcome.reels[i], key: x.key + 1 })))
      later(() => finish(outcome, spent), 260)
      return
    }
    setReels(outcome.reels.map((sym, i) => ({ mode: 'fast', sym, key: reels[i].key + 1 })))
    const tease = outcome.reels[0] === outcome.reels[1]
    const stopAt = [STOP_AT[0], STOP_AT[1], tease ? TEASE.stopAt : STOP_AT[2]]
    stopAt.forEach((ms, i) => {
      later(() => {
        setReel(i, { mode: 'stop' })
        haptic(i === 2 ? 26 : 10)
      }, ms)
    })
    if (tease) later(() => setReel(2, { mode: 'slow' }), TEASE.slowFrom)
    later(() => finish(outcome, spent), stopAt[2] + 380)
  }

  function pull() {
    if (spinning || lever) return
    setLever(true)
    later(() => setLever(false), 520)
    spin()
  }

  const kind = result?.kind
  const winning = !!kind && kind !== 'loss'
  const teasing = spinning && reels[2].mode === 'slow'
  const jackpotText = theme === 'krampus' ? t('slotsJackpotKrampus') : theme === 'loewen' ? t('slotsJackpotLoewen') : t('slotsJackpot')
  const boomText = theme === 'muenchen' ? t('slotsZapft') : jackpotText
  const sparks = useMemo(
    () => Array.from({ length: 18 }, (_, i) => ({ x: `${(i * 37 + randInt(25)) % 100}%`, d: `${randInt(500)}ms`, s: 0.7 + randInt(8) / 10 })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fx],
  )
  const massiMood = cheer ? 'cheer' : streak >= 3 ? 'empty' : 'idle'
  const lionMood = cheer ? 'celebrate' : streak >= 3 ? 'roar' : 'idle'
  const names = SLOT_SYMBOLS[theme]
  const tierLabel = { common: t('slotsPayCommon'), mid: t('slotsPayMid'), rare: t('slotsPayRare') } as const

  return (
    <div className={`sl sl-${theme}`} data-theme={theme} data-spinning={spinning ? '1' : '0'} data-result={kind ?? ''}>
      <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
        <filter id="sl-vblur" x="-10%" y="-5%" width="120%" height="110%">
          <feGaussianBlur stdDeviation="0 5" />
        </filter>
        <filter id="sl-vblur-soft" x="-10%" y="-5%" width="120%" height="110%">
          <feGaussianBlur stdDeviation="0 2" />
        </filter>
      </svg>

      <div className="sl-cab">
        <Bulbs />
        <header className="sl-head">
          <div className="sl-plate-wrap">
            <div className="sl-plate">
              <Cherry size={16} strokeWidth={2.4} aria-hidden /> {t('slotsTitle')}
            </div>
            <div className="sl-sub">{t('slotsDesc')}</div>
          </div>
          {theme === 'muenchen' && (
            <div className="sl-mascot" aria-hidden>
              {(cheer || streak >= 3) && <div className="sl-bubble">{cheer ? t('slotsWin') : t('slotsLose')}</div>}
              <MassiSprite mood={massiMood} size={76} />
            </div>
          )}
          {theme === 'loewen' && (
            <div className="sl-mascot" aria-hidden>
              {(cheer || streak >= 3) && <div className="sl-bubble">{cheer ? t('slotsWin') : t('slotsLose')}</div>}
              <LionSprite mood={lionMood} size={76} />
            </div>
          )}
        </header>

        <div className="sl-body">
          <div className="sl-reels-wrap" ref={reelsRef}>
            <div className="sl-reels">
              {reels.map((r, i) => (
                <Reel key={i} i={i} state={r} strip={strips[i]} theme={theme} win={winning} tease={teasing && i === 2} label={t('slotsReel', { n: i + 1 })} />
              ))}
            </div>
            <div className={`sl-payline ${winning ? 'sl-payline-on' : ''}`} aria-hidden />
            {!pixel && winning && (
              <div className="sl-sparks" key={`sp${fx}`} aria-hidden>
                {sparks.map((s, i) => (
                  <span key={i} style={{ left: s.x, animationDelay: s.d, fontSize: `${s.s}rem` }}>
                    ✦
                  </span>
                ))}
              </div>
            )}
            {!pixel && winning && <Confetti burst={fx} />}
            {kind === 'jackpot' && (
              <div className="sl-boom" key={`boom${result?.id}`} aria-hidden>
                <span>{boomText}</span>
              </div>
            )}
          </div>
          <button type="button" data-testid="slots-lever" className="sl-lever" data-down={lever ? '1' : '0'} onClick={pull} disabled={spinning} aria-label={t('slotsLever')} title={t('slotsLever')}>
            <span className="sl-lever-slot" aria-hidden />
            <span className="sl-lever-arm" aria-hidden>
              <span className="sl-lever-ball" />
            </span>
            <span className="sl-lever-base" aria-hidden />
          </button>
        </div>

        <div className="sl-banner-slot" aria-live="polite">
          {result && (
            <>
              <div data-testid="slots-result" data-kind={result.kind} key={result.id} className={`sl-banner sl-banner-${result.kind}`}>
                {result.kind === 'jackpot' ? jackpotText : result.kind === 'triple' ? t('slotsTriple', { n: result.net }) : t('slotsNothing')}
              </div>
              {result.near && result.kind === 'loss' && <div className="sl-near">{t('slotsNearMiss')}</div>}
            </>
          )}
          {!result && spinning && <div className="sl-wait">{t('slotsSpinning')}</div>}
        </div>

        <button type="button" data-testid="slots-spin" className="sl-spin" onClick={spin} disabled={spinning || stake <= 0 || balance < stake}>
          <span className="sl-spin-label">{t('slotsSpin')}</span>
          {stake > 0 && <span className="sl-spin-cost tnum">−{stake}</span>}
        </button>
        <Bulbs />
      </div>

      <div className="mt-6">
        <StakePicker value={stake} onChange={setStake} balance={balance} disabled={spinning} />
      </div>

      <div className="mt-6">
        <div className="eyebrow mb-2.5">{t('slotsHistory')}</div>
        <div data-testid="slots-history" className="sl-hist">
          {history.length === 0 && <span className="font-serif text-[1rem] text-muted">{t('slotsHistoryEmpty')}</span>}
          {history.map((h) => (
            <span key={h.id} className={`sl-hist-chip sl-hist-${h.kind}`} title={h.net > 0 ? `+${h.net}` : `${h.net}`}>
              {h.kind === 'loss' ? <span className="sl-hist-x">✕</span> : <SlotSymbol theme={theme} index={h.sym} className="sl-hist-sym" />}
              <span className="tnum sl-hist-n">{h.net > 0 ? `+${h.net}` : h.net}</span>
            </span>
          ))}
        </div>
      </div>

      <details className="sl-pay mt-6">
        <summary className="eyebrow cursor-pointer select-none py-2">{t('slotsPaytable')}</summary>
        <ul className="mt-3 space-y-2.5">
          <li className="sl-pay-row sl-pay-jackpot">
            <span className="sl-pay-icons">
              <SlotSymbol theme={theme} index={SLOT_JACKPOT} className="sl-hist-sym" />
            </span>
            <span className="min-w-0 flex-1 font-condensed text-[0.9rem] tracking-[0.08em]">{t('slotsPayJackpot')}</span>
            <span className="numeral text-[1.3rem]">×{SLOT_JACKPOT_MULT}</span>
          </li>
          {SLOT_TIERS.map((tier) => (
            <li key={tier.id} className="sl-pay-row">
              <span className="sl-pay-icons">
                {tier.symbols.map((s) => (
                  <SlotSymbol key={s} theme={theme} index={s} className="sl-hist-sym" />
                ))}
              </span>
              <span className="min-w-0 flex-1 font-condensed text-[0.9rem] tracking-[0.08em]" title={tier.symbols.map((s) => names[s]).join(', ')}>
                {tierLabel[tier.id]}
              </span>
              <span className="numeral text-[1.3rem]">×{tier.mult}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-serif text-[1rem] text-muted">{t('slotsPayLine', { n: `2–${SLOT_JACKPOT_MULT}` })}</p>
      </details>
    </div>
  )
}
