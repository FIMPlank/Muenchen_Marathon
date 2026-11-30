import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { randInt } from '../../lib/games/core'
import { haptic, prefersReducedMotion, useWallet } from './wallet'
import { StakePicker } from './StakePicker'
import { Confetti } from './Confetti'

type Side = 'heads' | 'tails'
const FLIP_MS = 1500

/** Kopf: Bavarian lozenge. Zahl: big "1" Taler with stars. Both gold. */
function CoinFace({ side }: { side: Side }) {
  const t = useT()
  return (
    <div className={`g-coin-face ${side === 'tails' ? 'g-coin-back' : ''} flex flex-col items-center justify-center text-[#5b3f0b]`}>
      <div className="absolute inset-[13%] rounded-full border border-dashed border-[#7d5812]/45" aria-hidden />
      {side === 'heads' ? (
        <svg viewBox="0 0 40 40" className="w-[42%]" aria-hidden>
          <path d="M20 3 37 20 20 37 3 20Z" fill="#0a0d13" />
          <path d="M20 3 37 20 20 20Z" fill="#3e9bf7" />
          <path d="M3 20 20 37 20 20Z" fill="#3e9bf7" />
          <path d="M20 3 37 20 20 37 3 20Z" fill="none" stroke="#fff0c2" strokeWidth="1.2" />
        </svg>
      ) : (
        <div className="numeral text-[4.2em] leading-none drop-shadow-[0_1px_0_rgba(255,240,194,.7)]">1</div>
      )}
      <div className="font-condensed mt-[6%] text-[0.62em] tracking-[0.3em]">{side === 'heads' ? t('gamesHeads') : t('gamesTails')}</div>
      <div className="font-condensed absolute top-[17%] text-[0.42em] tracking-[0.34em] opacity-70">★ Taler ★</div>
    </div>
  )
}

export function CoinFlip() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const { balance, take, add } = useWallet()
  const [choice, setChoice] = useState<Side>('heads')
  const [stake, setStake] = useState(10)
  const [rotation, setRotation] = useState(0)
  const [flipping, setFlipping] = useState(false)
  const [tossKey, setTossKey] = useState(0)
  const [result, setResult] = useState<{ side: Side; won: boolean | null; delta: number } | null>(null)
  const [history, setHistory] = useState<Side[]>([])
  const [burst, setBurst] = useState(0)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  // keep the stake affordable
  useEffect(() => {
    if (stake > balance && !flipping) setStake(balance >= 5 ? 5 : 0)
  }, [balance, stake, flipping])

  function flip() {
    if (flipping) return
    if (stake > 0 && !take(stake)) {
      toast(t('gamesNotEnough'), 'error')
      return
    }
    const side: Side = randInt(2) === 0 ? 'heads' : 'tails'
    const reduced = prefersReducedMotion()
    const base = Math.ceil(rotation / 360) * 360
    setRotation(base + (reduced ? 0 : 360 * 6) + (side === 'tails' ? 180 : 0))
    setTossKey((k) => k + 1)
    setFlipping(true)
    setResult(null)
    haptic(15)
    timer.current = window.setTimeout(
      () => {
        setFlipping(false)
        setHistory((h) => [side, ...h].slice(0, 10))
        if (stake > 0) {
          const won = side === choice
          if (won) {
            add(stake * 2)
            setBurst((b) => b + 1)
            haptic([30, 40, 30])
          } else haptic(80)
          setResult({ side, won, delta: won ? stake : -stake })
        } else {
          setResult({ side, won: null, delta: 0 })
          haptic(30)
        }
      },
      reduced ? 50 : FLIP_MS,
    )
  }

  const sideLabel = (s: Side) => (s === 'heads' ? t('gamesHeads') : t('gamesTails'))

  return (
    <div className="grid items-center gap-8 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @lg:gap-10">
      {/* stage */}
      <div className="relative flex flex-col items-center pt-4">
        <div className="g-coin-stage relative h-[200px] w-[200px] text-[22px] sm:h-[230px] sm:w-[230px] sm:text-[25px]">
          <div key={tossKey} className={`h-full w-full ${tossKey ? 'g-toss' : ''}`}>
            <div className="g-coin" style={{ transform: `rotateY(${rotation}deg)` }}>
              <CoinFace side="heads" />
              <CoinFace side="tails" />
            </div>
          </div>
          <Confetti burst={burst} />
        </div>
        <div key={`s${tossKey}`} className={`mt-5 h-3 w-36 rounded-[50%] bg-black/60 blur-md ${tossKey ? 'g-toss-shadow' : ''}`} aria-hidden />

        <div className="mt-5 flex min-h-[78px] flex-col items-center justify-center text-center" aria-live="polite">
          {flipping ? (
            <div className="font-condensed text-[0.9rem] tracking-[0.2em] text-muted">{t('gamesFlipping')}</div>
          ) : result ? (
            <div className="animate-pop">
              <div className="font-display text-[2.3rem]">{t('gamesResultIs', { side: sideLabel(result.side) })}</div>
              {result.won != null && (
                <div className={`numeral mt-2 text-[1.3rem] ${result.won ? 'text-gold-400' : 'text-race-400'}`}>
                  {result.won ? t('gamesYouWin') : t('gamesYouLose')} · {result.delta > 0 ? `+${result.delta}` : `−${Math.abs(result.delta)}`}
                </div>
              )}
            </div>
          ) : (
            <div className="font-serif text-[1.15rem] text-muted">{t('gamesCoinDesc')}</div>
          )}
        </div>
      </div>

      {/* controls */}
      <div className="space-y-6">
        <div>
          <div className="eyebrow mb-2.5">{t('gamesHeads')} / {t('gamesTails')}</div>
          <div className="grid grid-cols-2 gap-2 rounded-full border border-paper/10 bg-ink-950 p-1.5" role="radiogroup">
            {(['heads', 'tails'] as Side[]).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={choice === s}
                disabled={flipping}
                onClick={() => setChoice(s)}
                className={`pressable flex min-h-14 items-center justify-center rounded-full font-condensed text-[0.95rem] tracking-[0.14em] ${
                  choice === s ? 'bg-paper text-ink-950' : 'text-muted hover:text-paper'
                }`}
              >
                {sideLabel(s)}
              </button>
            ))}
          </div>
        </div>
        <StakePicker value={stake} onChange={setStake} balance={balance} allowAll allowNone disabled={flipping} />
        <button type="button" data-testid="coin-flip" onClick={flip} disabled={flipping} className="btn-primary w-full !min-h-16 text-[1.05rem]">
          {flipping ? t('gamesFlipping') : stake > 0 ? `${t('gamesFlip')} · ${stake}` : t('gamesFlip')}
        </button>
        <div>
          <div className="eyebrow mb-2.5">{t('gamesHistory')}</div>
          <div className="flex min-h-9 flex-wrap items-center gap-1.5">
            {history.length === 0 && <span className="font-serif text-muted">—</span>}
            {history.map((h, i) => (
              <span
                key={history.length - i}
                title={sideLabel(h)}
                className={`flex h-8 w-8 items-center justify-center rounded-full font-condensed text-[0.7rem] ${
                  h === 'heads' ? 'bg-sky-500 text-ink-950' : 'bg-gold-400 text-ink-950'
                } ${i === 0 ? 'animate-pop ring-2 ring-paper/60 ring-offset-2 ring-offset-ink-850' : 'opacity-80'}`}
              >
                {sideLabel(h).slice(0, 1)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
