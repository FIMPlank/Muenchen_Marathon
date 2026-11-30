import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, Gauge, Info, Play, Repeat, ScrollText, X } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import type { StringKey } from '../../i18n/strings'
import {
  GAMBLE_MAX,
  PAYLINES,
  VS_BETS,
  VS_EXP_PAY,
  VS_FS_AWARD,
  VS_FS_CAP,
  VS_HIGH,
  VS_LINES,
  VS_LOW,
  VS_PAY,
  VS_REELS,
  VS_ROWS,
  VS_SCATTER_PAY,
  VS_SPECIAL,
  VS_STRIPS,
  VS_VOLLBILD_HIGH,
  VS_VOLLBILD_LOW,
  gambleDraw,
  randInt,
  vsAnticipation,
  vsEvaluate,
  vsExpandMin,
  vsPickExpander,
  vsSpin,
  type GambleColor,
  type SlotTheme,
  type VsEval,
  type VsGrid,
} from '../../lib/games/core'
import { haptic, prefersReducedMotion, useWallet } from './wallet'
import { StakePicker } from './StakePicker'
import { VsSymbol, vsName } from './VideoSlotSymbols'
import { MassiSprite } from '../sprites/MassiSprite'
import { LionSprite } from '../sprites/LionSprite'
import { burst } from '../fieber/PixelBurst'
import { shake } from '../fieber/ScreenShake'
import { brass } from '../bierzelt/events'
import './slots.css'
import './videoslot.css'

type Mode = 'stop' | 'fast' | 'slow'
type Stage = 'idle' | 'spinning' | 'present'
interface Fs {
  sym: number
  done: number
  total: number
  win: number
}
interface Gamble {
  amount: number
  step: number
  card: GambleColor | null
  lost: boolean
}
interface Result {
  id: number
  kind: 'win' | 'loss' | 'freespins' | 'vollbild'
  amount: number
}

const LINE_COLORS = ['#ffe27a', '#4cc3ff', '#ff5a8a', '#7dff9a', '#ff9a3d', '#c08aff', '#ff6a55', '#5ae6d8', '#f0f06a', '#ff8ad8']
const BURST_COLORS: Record<SlotTheme, string[]> = {
  christkindl: ['#f6c552', '#fff3c4', '#ff3d2e', '#f3eee4', '#3e9bf7'],
  krampus: ['#ff3d2e', '#a3123e', '#f6c552', '#fff3c4'],
  muenchen: ['#ffc21a', '#ffe27a', '#fff6dc', '#4cc3ff', '#ff2e7a'],
  loewen: ['#5aa0e6', '#1a62b8', '#ffffff', '#c8d8e8'],
}

const randSym = () => {
  const r = randInt(100)
  return r < 70 ? VS_LOW[randInt(5)] : r < 94 ? VS_HIGH[randInt(4)] : VS_SPECIAL
}
const decoStrip = () => Array.from({ length: 12 }, randSym)
const initialGrid = (): VsGrid => VS_STRIPS.map((s) => {
  const p = randInt(s.length)
  return [0, 1, 2].map((k) => s[(p + k) % s.length])
})

/** dev-only: ?videoForce=freespins|vollbild|win|loss (screenshots) */
function forcedGrid(fsSym: number | null): VsGrid | null {
  if (!import.meta.env.DEV) return null
  let want: string | null = null
  try {
    want = new URLSearchParams(window.location.search).get('videoForce')
  } catch {
    return null
  }
  if (!want) return null
  if (want === 'freespins' && fsSym !== null) return null
  if (want === 'vollbild' && fsSym === null) {
    const s = VS_HIGH[randInt(4)]
    return Array.from({ length: VS_REELS }, () => [s, s, s])
  }
  for (let i = 0; i < 30000; i++) {
    const g = vsSpin(randInt, fsSym)
    const ev = vsEvaluate(g, 10, fsSym)
    if (want === 'freespins' && ev.trigger && !ev.vollbild) return g
    if (want === 'vollbild' && ev.vollbild) return g
    if (want === 'win' && ev.total > 0 && !ev.trigger && !ev.vollbild) return g
    if (want === 'loss' && ev.total === 0) return g
  }
  return null
}

function CountUp({ value, ms = 700 }: { value: number; ms?: number }) {
  const [v, setV] = useState(prefersReducedMotion() ? value : 0)
  useEffect(() => {
    if (prefersReducedMotion()) {
      setV(value)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms)
      setV(Math.round(value * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, ms])
  return <span className="tnum">{v}</span>
}

function Bulbs({ n = 17 }: { n?: number }) {
  return (
    <div className="sl-bulbs" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ ['--i' as string]: i }} />
      ))}
    </div>
  )
}

/** a payline drawn as a miniature (info sheet) */
function PatternMini({ line, color }: { line: number[]; color: string }) {
  return (
    <svg viewBox="0 0 5 3" className="vs-mini" aria-hidden>
      {Array.from({ length: 15 }, (_, k) => (
        <rect key={k} x={(k % 5) + 0.1} y={Math.floor(k / 5) + 0.1} width="0.8" height="0.8" className="vs-mini-cell" />
      ))}
      <polyline points={line.map((r, i) => `${i + 0.5},${r + 0.5}`).join(' ')} fill="none" stroke={color} strokeWidth="0.16" strokeLinejoin="round" strokeLinecap="round" />
      {line.map((r, i) => (
        <circle key={i} cx={i + 0.5} cy={r + 0.5} r="0.2" fill={color} />
      ))}
    </svg>
  )
}

function Reel({
  i,
  mode,
  col,
  deco,
  landKey,
  expanding,
  dim,
  hot,
  ant,
  theme,
  label,
  lit,
}: {
  i: number
  mode: Mode
  col: number[]
  deco: number[]
  landKey: number
  expanding: boolean
  dim: boolean
  hot: boolean[]
  ant: boolean
  theme: SlotTheme
  label: string
  lit: Set<number>
}) {
  return (
    <div
      data-testid={`video-reel-${i}`}
      data-state={mode}
      data-symbols={col.join(',')}
      role="img"
      aria-label={`${label}: ${col.map((s) => vsName(theme, s)).join(', ')}`}
      className={`vs-reel ${ant ? 'vs-ant' : ''} ${expanding ? 'vs-expanding' : ''}`}
    >
      <div className={`vs-window ${dim ? 'vs-dim' : ''}`}>
        {mode === 'stop' ? (
          <div key={landKey} className="vs-col vs-land">
            {col.map((s, r) => (
              <div key={r} className={`vs-cell ${hot[r] ? 'vs-hot' : ''} ${lit.has(r) ? 'vs-lit' : ''} ${s === VS_SPECIAL ? 'vs-cell-special' : ''}`}>
                <VsSymbol theme={theme} sym={s} />
              </div>
            ))}
          </div>
        ) : (
          <div className={`vs-strip vs-roll-${mode}`} style={{ height: `${(deco.length * 2 * 100) / VS_ROWS}%` }}>
            {deco.concat(deco).map((s, k) => (
              <div className="vs-cell" key={k}>
                <VsSymbol theme={theme} sym={s} />
              </div>
            ))}
          </div>
        )}
        <div className="sl-glass" aria-hidden />
      </div>
    </div>
  )
}

export function VideoSlot() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const edition = useApp((s) => s.edition)
  const special = useApp((s) => s.krampusActive)
  const theme: SlotTheme = edition === 'muenchen' ? (special ? 'loewen' : 'muenchen') : special ? 'krampus' : 'christkindl'
  const pixel = theme === 'muenchen' || theme === 'loewen'
  const { balance } = useWallet()

  const [bet, setBet] = useState(10)
  const [cols, setCols] = useState<VsGrid>(initialGrid)
  const [modes, setModes] = useState<Mode[]>(() => Array(VS_REELS).fill('stop'))
  const [landKeys, setLandKeys] = useState<number[]>(() => Array(VS_REELS).fill(0))
  const [deco, setDeco] = useState<number[][]>(() => Array.from({ length: VS_REELS }, decoStrip))
  const [stage, setStage] = useState<Stage>('idle')
  const [ant, setAnt] = useState<boolean[]>(() => Array(VS_REELS).fill(false))
  const [expandSet, setExpandSet] = useState<number[]>([])
  const [hl, setHl] = useState<{ line: number; cells: number } | null>(null)
  const [hlAll, setHlAll] = useState<{ r: number; k: number }[] | null>(null)
  const [label, setLabel] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [fs, setFs] = useState<Fs | null>(null)
  const [intro, setIntro] = useState<{ cur: number; open: boolean; done: boolean } | null>(null)
  const [vb, setVb] = useState<{ sym: number; amount: number } | null>(null)
  const [fsEnd, setFsEnd] = useState<{ win: number; spins: number } | null>(null)
  const [gamble, setGamble] = useState<Gamble | null>(null)
  const [retrig, setRetrig] = useState(0)
  const [auto, setAuto] = useState(0)
  const [turbo, setTurbo] = useState(false)
  const [info, setInfo] = useState(false)
  const [cheer, setCheer] = useState(false)

  // latest values for the long-running async flow
  const S = useRef({ bet, theme, t, turbo, auto })
  S.current = { bet, theme, t, turbo, auto }
  const epoch = useRef(0)
  const alive = useRef(true)
  const timers = useRef<number[]>([])
  const owed = useRef(0) // win not yet credited (held for the gamble); credited on unmount so a leave never eats it
  const fsRef = useRef<Fs | null>(null)
  const idRef = useRef(0)
  const reelsRef = useRef<HTMLDivElement>(null)
  const gambleRef = useRef<Gamble | null>(null)
  const dismiss = useRef<(() => void) | null>(null)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      epoch.current++
      timers.current.forEach((x) => window.clearTimeout(x))
      dismiss.current?.()
      if (owed.current > 0) useWallet.getState().add(owed.current)
      owed.current = 0
    }
  }, [])
  useEffect(() => {
    const min = VS_BETS.filter((b) => b <= balance)
    if (stage === 'idle' && !fsRef.current && bet > balance && min.length) setBet(min[min.length - 1])
  }, [balance, bet, stage])

  const reduced = () => prefersReducedMotion()
  const speed = () => (reduced() ? 0.25 : S.current.turbo ? 0.45 : 1)
  /** wait; resolves false when this flow was superseded (new spin / unmount) */
  const wait = (ms: number, e: number) =>
    new Promise<boolean>((res) => {
      const id = window.setTimeout(() => res(alive.current && e === epoch.current), Math.max(0, ms * speed()))
      timers.current.push(id)
    })
  const waitDismiss = (ms: number, e: number) =>
    new Promise<boolean>((res) => {
      const done = () => {
        dismiss.current = null
        res(alive.current && e === epoch.current)
      }
      dismiss.current = done
      timers.current.push(window.setTimeout(done, ms))
    })

  function credit() {
    if (owed.current > 0) useWallet.getState().add(owed.current)
    owed.current = 0
  }
  function collect() {
    credit()
    gambleRef.current = null
    setGamble(null)
    haptic(12)
  }

  function fx(big: boolean, strong = false) {
    haptic(strong ? [60, 40, 60, 40, 60, 40, 240] : big ? [40, 30, 40, 30, 90] : [30, 20, 30])
    setCheer(true)
    window.setTimeout(() => alive.current && setCheer(false), 2400)
    if (pixel || strong) {
      const r = reelsRef.current?.getBoundingClientRect()
      const x = r ? r.left + r.width / 2 : window.innerWidth / 2
      const y = r ? r.top + r.height / 2 : window.innerHeight / 2
      const colors = BURST_COLORS[S.current.theme]
      if (pixel) shake(strong ? 800 : big ? 420 : 240)
      burst(x, y, { count: strong ? 90 : big ? 44 : 22, colors, speed: strong ? 10 : 7, life: strong ? 1400 : 900 })
    }
  }

  async function playLines(ev: VsEval, e: number): Promise<boolean> {
    const lines = ev.lineWins
    const tt = S.current.t
    if (ev.expanded.length > 0 && ev.expandPay > 0) {
      setLabel(tt('videoExpandPays', { n: ev.expandPay }))
      setHlAll(ev.expanded.flatMap((r) => [0, 1, 2].map((k) => ({ r, k }))))
      if (!(await wait(900, e))) return false
      setHlAll(null)
    }
    if (ev.scatterPay > 0) {
      const cells: { r: number; k: number }[] = []
      ev.shown.forEach((c, r) => c.forEach((s, k) => s === VS_SPECIAL && cells.push({ r, k })))
      setLabel(tt('videoScatterWin', { c: ev.scatterCount, n: ev.scatterPay }))
      setHlAll(cells)
      if (!(await wait(900, e))) return false
      setHlAll(null)
    }
    // MUSTER: lines one after another, best first
    const order = lines.slice().sort((a, b) => b.pay - a.pay)
    const per = order.length > 6 ? 520 : 800
    for (const w of order) {
      setHl({ line: w.line, cells: w.cells })
      setLabel(tt('videoLineWin', { n: w.line + 1, c: w.count, s: symLabel(w.sym), p: w.pay }))
      if (!(await wait(per, e))) return false
    }
    setHl(null)
    return true
  }

  const symLabel = (sym: number) => {
    const key = symKey(S.current.theme, sym)
    return key ? S.current.t(key) : vsName(S.current.theme, sym)
  }

  async function runSpin(isFree: boolean): Promise<void> {
    const e = ++epoch.current
    dismiss.current?.()
    const bt = S.current.bet
    if (!isFree) {
      credit() // an uncollected win is banked when the next spin starts
      gambleRef.current = null
      setGamble(null)
      if (!useWallet.getState().take(bt)) {
        toast(S.current.t('gamesNotEnough'), 'error')
        setAuto(0)
        setStage('idle')
        return
      }
    }
    const fsSym = fsRef.current?.sym ?? null
    const g = forcedGrid(fsSym) ?? vsSpin(randInt, fsSym)
    const ev = vsEvaluate(g, bt, fsSym)
    owed.current += ev.total
    setStage('spinning')
    setResult(null)
    setHl(null)
    setHlAll(null)
    setLabel('')
    setExpandSet([])
    setCheer(false)
    setAnt(Array(VS_REELS).fill(false))
    haptic(14)

    const antArr = vsAnticipation(g)
    setDeco(Array.from({ length: VS_REELS }, decoStrip))
    setModes(Array(VS_REELS).fill('fast'))
    const stopReel = (i: number) => {
      setCols((c) => c.map((x, k) => (k === i ? g[i] : x)))
      setModes((m) => m.map((x, k) => (k === i ? 'stop' : x)))
      setLandKeys((l) => l.map((x, k) => (k === i ? x + 1 : x)))
      setAnt((a) => a.map((x, k) => (k === i ? false : x)))
      haptic(i === VS_REELS - 1 ? 24 : 8)
    }
    if (!(await wait(isFree ? 480 : 640, e))) return
    for (let i = 0; i < VS_REELS; i++) {
      if (antArr[i]) {
        setModes((m) => m.map((x, k) => (k === i ? 'slow' : x)))
        setAnt((a) => a.map((x, k) => (k === i ? true : x)))
        haptic([10, 20, 10])
        if (!(await wait(1100, e))) return
      }
      stopReel(i)
      if (i < VS_REELS - 1 && !(await wait(antArr[i + 1] ? 260 : 230, e))) return
    }
    if (!(await wait(260, e))) return

    // free spins: expanding symbol fills its reels
    if (ev.expanded.length > 0) {
      setExpandSet(ev.expanded)
      setLandKeys((l) => l.map((x, k) => (ev.expanded.includes(k) ? x + 1 : x)))
      setCols(ev.shown.map((c) => c.slice()))
      haptic([30, 20, 60])
      if (pixel) shake(300)
      if (!(await wait(950, e))) return
    }

    // present
    setStage('present')
    const id = ++idRef.current
    const feature = ev.trigger || !!ev.vollbild
    if (ev.vollbild) {
      const r = { id, kind: 'vollbild' as const, amount: ev.total }
      setResult(r)
      credit()
      if (fsRef.current) {
        fsRef.current = { ...fsRef.current, win: fsRef.current.win + ev.total }
        setFs(fsRef.current)
      }
      fx(true, true)
      setVb({ sym: ev.vollbild.sym, amount: ev.total })
      if (pixel) {
        window.setTimeout(() => {
          if (!alive.current) return
          brass('prost')
        }, 1500)
      }
      const ok = await waitDismiss(S.current.turbo ? 3500 : 7500, e)
      setVb(null)
      if (!ok) return
    } else if (ev.total > 0) {
      setResult({ id, kind: 'win', amount: ev.total })
      if (isFree) {
        credit()
        fsRef.current = { ...fsRef.current!, win: fsRef.current!.win + ev.total }
        setFs(fsRef.current)
      } else if (!ev.trigger && S.current.auto <= 0) {
        const gm = { amount: owed.current, step: 0, card: null, lost: false }
        gambleRef.current = gm
        setGamble(gm)
      }
      fx(ev.total >= bt * 5)
      if (!(await playLines(ev, e))) return
    } else {
      setResult({ id, kind: 'loss', amount: 0 })
      haptic(14)
    }

    if (ev.trigger) {
      credit()
      gambleRef.current = null
      setGamble(null)
      if (isFree) {
        const cur = fsRef.current!
        if (cur.total + VS_FS_AWARD <= VS_FS_CAP) {
          fsRef.current = { ...cur, total: cur.total + VS_FS_AWARD }
          setFs(fsRef.current)
          setRetrig((n) => n + 1)
          haptic([40, 30, 40, 30, 120])
          if (!(await wait(1500, e))) return
        }
      } else {
        setResult({ id, kind: 'freespins', amount: ev.total })
        if (!(await wait(700, e))) return
        await runFreeSpins(e)
        return
      }
    }
    setHl(null)

    if (isFree) return
    // base game wrap-up: autoplay continues unless a feature fired
    setStage('idle')
    if (feature) {
      setAuto(0)
      return
    }
    if (S.current.auto > 0) {
      const next = S.current.auto - 1
      setAuto(next)
      S.current.auto = next
      credit()
      if (next > 0) {
        if (!(await wait(ev.total > 0 ? 900 : 450, e))) return
        if (useWallet.getState().balance < S.current.bet) {
          setAuto(0)
          toast(S.current.t('gamesNotEnough'), 'error')
          return
        }
        void runSpin(false)
      }
    }
  }

  async function runFreeSpins(e: number): Promise<void> {
    const sym = vsPickExpander()
    setIntro({ cur: VS_LOW[0], open: false, done: false })
    if (!(await wait(500, e))) return setIntro(null)
    setIntro({ cur: VS_LOW[0], open: true, done: false })
    haptic([20, 30, 20])
    if (!(await wait(900, e))) return setIntro(null)
    // flipping carousel that slows down and lands on the expanding symbol
    const seq: number[] = []
    for (let k = 0; k < 15; k++) seq.push(k === 14 ? sym : [...VS_LOW, ...VS_HIGH][randInt(9)])
    for (let k = 0; k < seq.length; k++) {
      setIntro({ cur: seq[k], open: true, done: false })
      haptic(6)
      if (!(await wait(70 + k * k * 2.6, e))) return setIntro(null)
    }
    setIntro({ cur: sym, open: true, done: true })
    haptic([50, 40, 50])
    if (pixel) burst(window.innerWidth / 2, window.innerHeight / 2, { count: 40, colors: BURST_COLORS[S.current.theme], speed: 7 })
    if (!(await wait(1700, e))) return setIntro(null)
    setIntro(null)
    fsRef.current = { sym, done: 0, total: VS_FS_AWARD, win: 0 }
    setFs(fsRef.current)
    setStage('idle')
    if (!(await wait(500, e))) return
    // run the free spins
    while (fsRef.current && fsRef.current.done < fsRef.current.total) {
      fsRef.current = { ...fsRef.current, done: fsRef.current.done + 1 }
      setFs(fsRef.current)
      await runSpin(true)
      if (!alive.current) return
      if (!(await waitFree())) return
    }
    const done = fsRef.current
    fsRef.current = null
    if (!done || !alive.current) return
    setFs(null)
    setExpandSet([])
    setFsEnd({ win: done.win, spins: done.total })
    haptic([40, 30, 40, 30, 120])
    if (done.win > 0) fx(true, done.win >= bet * 20)
    await waitDismissFree(S.current.turbo ? 2500 : 6000)
    setFsEnd(null)
    setStage('idle')
    setResult({ id: ++idRef.current, kind: 'win', amount: done.win })
    setAuto(0)
  }
  // the free-spin loop owns the epoch: it simply waits between spins
  const waitFree = () =>
    new Promise<boolean>((res) => {
      timers.current.push(window.setTimeout(() => res(alive.current), 650 * speed()))
    })
  const waitDismissFree = (ms: number) =>
    new Promise<void>((res) => {
      const done = () => {
        dismiss.current = null
        res()
      }
      dismiss.current = done
      timers.current.push(window.setTimeout(done, ms))
    })

  function spinClick() {
    if (stage === 'spinning' || fs || intro || vb || fsEnd) return
    if (bet > balance && owed.current + balance < bet) {
      toast(t('gamesNotEnough'), 'error')
      return
    }
    void runSpin(false)
  }
  function toggleAuto() {
    if (auto > 0) {
      setAuto(0)
      S.current.auto = 0
      return
    }
    setAuto(10)
    S.current.auto = 10
    if (stage !== 'spinning' && !fs) void runSpin(false)
  }
  function pickGamble(color: GambleColor) {
    const gm = gambleRef.current
    if (!gm || gm.card || gm.lost) return
    const d = gambleDraw(color)
    haptic(d.win ? [30, 20, 60] : 40)
    const shown = { ...gm, card: d.card }
    gambleRef.current = shown
    setGamble(shown)
    window.setTimeout(() => {
      if (!alive.current || gambleRef.current !== shown) return
      if (d.win) {
        owed.current = shown.amount * 2
        const next = { amount: shown.amount * 2, step: shown.step + 1, card: null, lost: false }
        if (next.step >= GAMBLE_MAX) {
          gambleRef.current = null
          setGamble(null)
          credit()
          setResult({ id: ++idRef.current, kind: 'win', amount: next.amount })
          fx(true)
        } else {
          gambleRef.current = next
          setGamble(next)
        }
        setResult({ id: ++idRef.current, kind: 'win', amount: shown.amount * 2 })
      } else {
        owed.current = 0
        const lost = { ...shown, lost: true }
        gambleRef.current = lost
        setGamble(lost)
        setResult({ id: ++idRef.current, kind: 'loss', amount: 0 })
        window.setTimeout(() => {
          if (!alive.current || gambleRef.current !== lost) return
          gambleRef.current = null
          setGamble(null)
        }, 1500)
      }
    }, reduced() ? 300 : 950)
  }

  // ───────── derived ─────────
  const title = theme === 'krampus' ? t('videoTitleKrampus') : theme === 'christkindl' ? t('videoTitleXmas') : t('videoTitleMuc')
  const spinning = stage === 'spinning'
  const lockedUi = !!fs || !!intro || !!vb || !!fsEnd
  const canSpin = !spinning && !lockedUi && (balance >= bet || owed.current + balance >= bet)
  const litFor = (r: number): Set<number> => {
    const s = new Set<number>()
    if (hl) {
      const row = PAYLINES[hl.line]
      if (row && r < hl.cells) s.add(row[r])
    }
    if (hlAll) hlAll.filter((c) => c.r === r).forEach((c) => s.add(c.k))
    return s
  }
  const showingWin = !!hl || !!hlAll
  const mascot = cheer ? (theme === 'loewen' ? 'celebrate' : 'cheer') : 'idle'
  const holding = gamble && !gamble.lost
  const risk = gamble ? gamble.amount : 0

  return (
    <div className={`sl sl-${theme} vs vs-${theme}`} data-theme={theme} data-stage={stage} data-fs={fs ? '1' : '0'} data-result={result?.kind ?? ''}>
      <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
        <filter id="vs-vblur" x="-10%" y="-5%" width="120%" height="110%">
          <feGaussianBlur stdDeviation="0 5" />
        </filter>
        <filter id="vs-vblur-soft" x="-10%" y="-5%" width="120%" height="110%">
          <feGaussianBlur stdDeviation="0 2" />
        </filter>
      </svg>

      <div className="vs-cab">
        <Bulbs />
        <header className="vs-head">
          <div className="vs-plate-wrap">
            <div className="vs-plate">
              <ScrollText size={16} strokeWidth={2.4} aria-hidden />
              <span>{title}</span>
            </div>
            <div className="vs-sub">{t('videoSub')}</div>
          </div>
          {(theme === 'muenchen' || theme === 'loewen') && (
            <div className="vs-mascot" aria-hidden>
              {theme === 'muenchen' ? <MassiSprite mood={cheer ? 'cheer' : 'idle'} size={64} /> : <LionSprite mood={mascot === 'celebrate' ? 'celebrate' : 'idle'} size={64} />}
            </div>
          )}
          <button type="button" data-testid="video-info" className="vs-tool" onClick={() => setInfo(true)} aria-label={t('videoInfo')} title={t('videoInfo')}>
            <Info size={18} strokeWidth={2.4} />
            <span>{t('videoInfoShort')}</span>
          </button>
        </header>

        {fs && (
          <div data-testid="video-freespins" className="vs-fsbar" key={`fs${retrig}`}>
            <span className="vs-fs-count">{t('videoFsCounter', { i: fs.done, n: fs.total })}</span>
            <span className="vs-fs-sym" title={t('videoFsExpander')}>
              <VsSymbol theme={theme} sym={fs.sym} />
              <em>{t('videoFsExpander')}</em>
            </span>
            <span className="vs-fs-win">
              {t('videoFsWin')} <b className="tnum">{fs.win}</b>
            </span>
            {retrig > 0 && <span className="vs-fs-plus">+{VS_FS_AWARD}</span>}
          </div>
        )}

        <div className={`vs-reels-wrap ${showingWin ? 'vs-winning' : ''}`} ref={reelsRef}>
          <div className="vs-reels">
            {cols.map((c, i) => (
              <Reel
                key={i}
                i={i}
                mode={modes[i]}
                col={c}
                deco={deco[i]}
                landKey={landKeys[i]}
                expanding={expandSet.includes(i)}
                dim={!!hl && showingWin}
                hot={[0, 1, 2].map((r) => !!hl && PAYLINES[hl.line][i] === r && i < hl.cells)}
                ant={ant[i]}
                theme={theme}
                label={t('slotsReel', { n: i + 1 })}
                lit={litFor(i)}
              />
            ))}
          </div>
          <svg className="vs-lines" viewBox={`0 0 ${VS_REELS} ${VS_ROWS}`} preserveAspectRatio="none" aria-hidden>
            {hl && (
              <g key={`${hl.line}-${label}`}>
                <polyline
                  className="vs-line vs-line-glow"
                  points={PAYLINES[hl.line].slice(0, hl.cells).map((r, i) => `${i + 0.5},${r + 0.5}`).join(' ')}
                  stroke={LINE_COLORS[hl.line]}
                  vectorEffect="non-scaling-stroke"
                />
                <polyline
                  className="vs-line"
                  points={PAYLINES[hl.line].slice(0, hl.cells).map((r, i) => `${i + 0.5},${r + 0.5}`).join(' ')}
                  stroke="#fff"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}
          </svg>
          {spinning && ant.some(Boolean) && <div className="vs-ant-msg">{t('videoAnticipate')}</div>}
        </div>

        <div className="vs-status" aria-live="polite">
          {result && (
            <div data-testid="video-result" data-kind={result.kind} data-amount={result.amount} key={result.id} className={`vs-banner vs-banner-${result.kind}`}>
              {result.kind === 'win' && (
                <>
                  {t('videoWin')} <CountUp value={result.amount} />
                </>
              )}
              {result.kind === 'freespins' && t('videoFsIntro')}
              {result.kind === 'vollbild' && t('videoVollbild')}
              {result.kind === 'loss' && t('videoNoWin')}
            </div>
          )}
          {!result && spinning && <div className="vs-wait">{t('videoSpinning')}</div>}
          {label && result?.kind === 'win' && showingWin && <div className="vs-linelabel">{label}</div>}
        </div>

        {holding && gamble && (
          <div className="vs-gamble" data-testid="video-gamble" role="group" aria-label={t('videoGamble')}>
            <div className="vs-gamble-head">
              <b>{t('videoGamble')}</b>
              <span>{t('videoGambleAt', { n: risk })}</span>
            </div>
            <div className="vs-gamble-body">
              <div className={`vs-card ${gamble.card ? `vs-card-${gamble.card}` : ''}`} data-testid="video-card" data-card={gamble.card ?? 'hidden'} aria-label={gamble.card ? t(gamble.card === 'red' ? 'videoRed' : 'videoBlack') : t('videoCardHidden')}>
                <span className="vs-card-face">{gamble.card ? (gamble.card === 'red' ? '♥' : '♠') : '?'}</span>
              </div>
              <div className="vs-ladder" aria-hidden>
                {Array.from({ length: GAMBLE_MAX }, (_, k) => (
                  <span key={k} className={`vs-rung ${k < gamble.step ? 'vs-rung-done' : ''} ${k === gamble.step ? 'vs-rung-now' : ''}`}>
                    {gamble.amount * Math.pow(2, k - gamble.step + 1)}
                  </span>
                )).reverse()}
              </div>
              <div className="vs-gamble-btns">
                <button type="button" data-testid="video-gamble-red" className="vs-gb vs-gb-red" disabled={!!gamble.card} onClick={() => pickGamble('red')}>
                  ♥ {t('videoRed')}
                </button>
                <button type="button" data-testid="video-gamble-black" className="vs-gb vs-gb-black" disabled={!!gamble.card} onClick={() => pickGamble('black')}>
                  ♠ {t('videoBlack')}
                </button>
                <button type="button" data-testid="video-collect" className="vs-gb vs-gb-collect" disabled={!!gamble.card} onClick={collect}>
                  {t('videoCollect')} · {risk}
                </button>
              </div>
            </div>
            <div className="vs-gamble-hint">{t('videoGambleHint', { n: gamble.step, m: GAMBLE_MAX })}</div>
          </div>
        )}
        {gamble?.lost && <div className="vs-gamble-lost">{t('videoGambleLose')}</div>}

        <div className="vs-controls">
          <div className="vs-bet">
            <StakePicker value={bet} onChange={setBet} balance={balance} options={VS_BETS} disabled={spinning || lockedUi} />
            <div className="vs-bet-note">{t('videoBetNote', { n: bet / VS_LINES })}</div>
          </div>
          <div className="vs-ctl-row">
            <button type="button" className={`vs-toggle ${auto > 0 ? 'vs-on' : ''}`} onClick={toggleAuto} aria-pressed={auto > 0} data-testid="video-auto" disabled={lockedUi && auto === 0}>
              <Repeat size={18} strokeWidth={2.4} />
              <span>{auto > 0 ? t('videoAutoLeft', { n: auto }) : t('videoAuto')}</span>
            </button>
            <button type="button" data-testid="video-spin" className="vs-spin" onClick={spinClick} disabled={!canSpin}>
              <Play size={22} strokeWidth={2.6} fill="currentColor" />
              <span className="vs-spin-label">{t('slotsSpin')}</span>
              <span className="vs-spin-cost tnum">−{bet}</span>
            </button>
            <button type="button" className={`vs-toggle ${turbo ? 'vs-on' : ''}`} onClick={() => setTurbo((v) => !v)} aria-pressed={turbo} data-testid="video-turbo">
              <Gauge size={18} strokeWidth={2.4} />
              <span>{t('videoTurbo')}</span>
            </button>
          </div>
        </div>
        <Bulbs />
      </div>

      {info && <InfoSheet theme={theme} bet={bet} onClose={() => setInfo(false)} />}
      {intro && <FsIntro theme={theme} intro={intro} />}
      {vb && <VollbildOverlay theme={theme} vb={vb} onClose={() => dismiss.current?.()} />}
      {fsEnd && <FsEndOverlay theme={theme} win={fsEnd.win} spins={fsEnd.spins} onClose={() => dismiss.current?.()} />}
    </div>
  )
}

/* ───────── symbol names ───────── */
function symKey(theme: SlotTheme, sym: number): StringKey | null {
  if (sym < 5) return null
  if (sym === VS_SPECIAL) return theme === 'krampus' ? 'videoSpecialKrampus' : theme === 'christkindl' ? 'videoSpecialXmas' : 'videoSpecialMuc'
  const n = vsName(theme, sym)
  const map: Record<string, StringKey> = {
    brezn: 'videoSymBrezn',
    weisswurst: 'videoSymWurst',
    lederhosn: 'videoSymHosn',
    mass: 'videoSymMass',
    loewe: 'videoSymLoewe',
    lebkuchen: 'videoSymHerz',
    kugel: 'videoSymKugel',
    rentier: 'videoSymRentier',
    christkind: 'videoSymChristkind',
    krampus: 'videoSymKrampus',
  }
  return map[n] ?? null
}

/* ───────── overlays (portalled so fixed positioning is never trapped by a transformed parent) ───────── */
function Overlay({ theme, className = '', children, role = 'dialog', label }: { theme: SlotTheme; className?: string; children: ReactNode; role?: string; label: string }) {
  return createPortal(
    <div className={`sl sl-${theme} vs vs-${theme} vs-ov ${className}`} data-theme={theme} role={role} aria-label={label}>
      {children}
    </div>,
    document.body,
  )
}

function InfoSheet({ theme, bet, onClose }: { theme: SlotTheme; bet: number; onClose: () => void }) {
  const t = useT()
  const lineBet = bet / VS_LINES
  const sym = (s: number) => {
    const k = symKey(theme, s)
    return k ? t(k) : vsName(theme, s)
  }
  const rows = [8, 7, 6, 5, 4, 3, 2, 1, 0]
  return (
    <Overlay theme={theme} className="vs-info" label={t('videoInfo')}>
      <div className="vs-sheet" data-testid="video-info-sheet">
        <div className="vs-sheet-head">
          <h2>{t('videoPaytable')}</h2>
          <button type="button" className="vs-close" onClick={onClose} aria-label={t('videoClose')} data-testid="video-info-close">
            <X size={22} strokeWidth={2.6} />
          </button>
        </div>
        <p className="vs-p">{t('videoInfoLead', { n: lineBet, bet })}</p>

        <h3 className="vs-h3">{t('videoPatterns')}</h3>
        <div className="vs-patterns">
          {PAYLINES.map((l, i) => (
            <div key={i} className="vs-pattern">
              <PatternMini line={l} color={LINE_COLORS[i]} />
              <span className="tnum">{i + 1}</span>
            </div>
          ))}
        </div>

        <h3 className="vs-h3">{t('videoPaytable')}</h3>
        <div className="vs-paytable">
          <div className="vs-pt-row vs-pt-head">
            <span />
            <span>2×</span>
            <span>3×</span>
            <span>4×</span>
            <span>5×</span>
          </div>
          {rows.map((s) => (
            <div key={s} className="vs-pt-row">
              <span className="vs-pt-sym">
                <VsSymbol theme={theme} sym={s} />
                <em>{s < 5 ? vsName(theme, s) : sym(s)}</em>
              </span>
              {VS_PAY[s].map((p, k) => (
                <span key={k} className="tnum">
                  {p > 0 ? p * lineBet : '–'}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="vs-p vs-p-small">{t('videoPayNote')}</p>

        <h3 className="vs-h3">
          <span className="vs-h3-sym">
            <VsSymbol theme={theme} sym={VS_SPECIAL} />
          </span>
          {sym(VS_SPECIAL)}
        </h3>
        <p className="vs-p">{t('videoInfoSpecial', { a: VS_SCATTER_PAY[3], b: VS_SCATTER_PAY[4], c: VS_SCATTER_PAY[5], n: VS_FS_AWARD })}</p>

        <h3 className="vs-h3">{t('videoFsIntro')}</h3>
        <p className="vs-p">{t('videoInfoFs', { n: VS_FS_AWARD })}</p>
        <div className="vs-paytable vs-paytable-exp">
          <div className="vs-pt-row vs-pt-head">
            <span>{t('videoExpandHead')}</span>
            <span>2</span>
            <span>3</span>
            <span>4</span>
            <span>5</span>
          </div>
          {[0, 4, 5, 8].map((s) => (
            <div key={s} className="vs-pt-row">
              <span className="vs-pt-sym">
                <VsSymbol theme={theme} sym={s} />
                <em>{s < 5 ? t('videoLowSyms') : sym(s)} · min {vsExpandMin(s)}</em>
              </span>
              {VS_EXP_PAY[s].map((p, k) => (
                <span key={k} className="tnum">
                  {p > 0 && k + 2 >= vsExpandMin(s) ? Math.round(p * bet) : '–'}
                </span>
              ))}
            </div>
          ))}
        </div>

        <h3 className="vs-h3">{t('videoVollbild')}</h3>
        <p className="vs-p">{t('videoInfoVb', { lo: VS_VOLLBILD_LOW, hi: VS_VOLLBILD_HIGH })}</p>
        <h3 className="vs-h3">{t('videoGamble')}</h3>
        <p className="vs-p">{t('videoInfoGamble', { n: GAMBLE_MAX })}</p>
        <button type="button" className="vs-sheet-ok" onClick={onClose}>
          {t('videoClose')}
        </button>
      </div>
    </Overlay>
  )
}

function FsIntro({ theme, intro }: { theme: SlotTheme; intro: { cur: number; open: boolean; done: boolean } }) {
  const t = useT()
  const key = symKey(theme, intro.cur)
  return (
    <Overlay theme={theme} className="vs-intro" label={t('videoFsIntro')}>
      <div className="vs-intro-in">
        <div className="vs-intro-title">{t('videoFsIntro')}</div>
        <div className={`vs-book ${intro.open ? 'vs-book-open' : ''}`} aria-hidden>
          <div className="vs-book-back" />
          <div className="vs-book-page">
            <div className="vs-flip" key={`${intro.cur}-${intro.done}`}>
              <VsSymbol theme={theme} sym={intro.cur} />
            </div>
          </div>
          <div className="vs-book-cover">
            <BookOpen size={46} strokeWidth={2} />
          </div>
        </div>
        <div className="vs-intro-sub">{intro.done ? t('videoFsPicked', { s: key ? t(key) : vsName(theme, intro.cur) }) : t('videoFsPick')}</div>
        {intro.done && <div className="vs-intro-n">{t('videoFsCount', { n: VS_FS_AWARD })}</div>}
      </div>
    </Overlay>
  )
}

function Snow() {
  const flakes = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ l: `${(i * 29) % 100}%`, d: `${(i * 137) % 3000}ms`, s: 6 + ((i * 7) % 10), t: `${3.5 + ((i * 13) % 30) / 10}s` })), [])
  return (
    <div className="vs-snow" aria-hidden>
      {flakes.map((f, i) => (
        <span key={i} style={{ left: f.l, animationDelay: f.d, width: f.s, height: f.s, animationDuration: f.t }} />
      ))}
    </div>
  )
}

function VollbildOverlay({ theme, vb, onClose }: { theme: SlotTheme; vb: { sym: number; amount: number }; onClose: () => void }) {
  const t = useT()
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setPhase((p) => p + 1), 1100)
    return () => window.clearInterval(id)
  }, [])
  const big =
    theme === 'muenchen' ? (phase % 2 === 0 ? t('slotsZapft') : t('videoVbProst')) : theme === 'loewen' ? t('videoVbSechzig') : theme === 'krampus' ? t('videoVbKrampus') : t('videoVollbild')
  return (
    <Overlay theme={theme} className="vs-vb" label={t('videoVollbild')}>
      <div className="vs-vb-in" data-testid="video-vollbild" onClick={onClose}>
        {theme === 'christkindl' && <Snow />}
        {theme === 'krampus' && (
          <>
            <div className="vs-chains" aria-hidden />
            <div className="vs-fire" aria-hidden />
          </>
        )}
        <div className="vs-vb-kicker">{t('videoVollbild')}</div>
        <div className="vs-vb-big" key={theme === 'muenchen' ? phase % 2 : 'x'}>
          {big}
        </div>
        <div className="vs-vb-hero" aria-hidden>
          {theme === 'muenchen' && <MassiSprite mood="cheer" size={200} />}
          {theme === 'loewen' && <LionSprite mood="celebrate" size={220} />}
          {theme === 'christkindl' && (
            <div className="vs-vb-sym">
              <VsSymbol theme={theme} sym={8} />
            </div>
          )}
          {theme === 'krampus' && (
            <div className="vs-vb-sym">
              <VsSymbol theme={theme} sym={8} />
            </div>
          )}
        </div>
        <div className="vs-vb-amount">
          +<CountUp value={vb.amount} ms={1800} />
        </div>
        <div className="vs-vb-sub">{t('videoVbSub')}</div>
        <button type="button" className="vs-sheet-ok" data-testid="video-vb-close" onClick={onClose}>
          {t('videoContinue')}
        </button>
      </div>
    </Overlay>
  )
}

function FsEndOverlay({ theme, win, spins, onClose }: { theme: SlotTheme; win: number; spins: number; onClose: () => void }) {
  const t = useT()
  return (
    <Overlay theme={theme} className="vs-intro vs-fsend" label={t('videoFsDone')}>
      <div className="vs-intro-in" data-testid="video-fs-end" onClick={onClose}>
        <div className="vs-intro-title">{t('videoFsDone')}</div>
        <div className="vs-vb-amount">
          +<CountUp value={win} ms={1400} />
        </div>
        <div className="vs-intro-sub">{t('videoFsSummary', { n: spins })}</div>
        <button type="button" className="vs-sheet-ok" data-testid="video-fs-done" onClick={onClose}>
          {t('videoContinue')}
        </button>
      </div>
    </Overlay>
  )
}
