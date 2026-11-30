import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Users, Sparkles, PenLine, X } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { pickIndex, spinTo } from '../../lib/games/core'
import { haptic, prefersReducedMotion, useWallet } from './wallet'
import { StakePicker } from './StakePicker'
import { Confetti } from './Confetti'
import { Avatar } from '../Avatar'

type Mode = 'group' | 'custom' | 'prize'
interface Entry {
  label: string
  color: string
  emoji?: string
  mult?: number
  joker?: boolean
}
const SPIN_MS = 5200
const PALETTE = ['#3e9bf7', '#f3eee4', '#ff3d2e', '#1c2230', '#6db7ff', '#f6c552', '#283041', '#ff6a55']
const CUSTOM_KEY = 'cmm.games.wheel.custom'
const DEFAULT_CUSTOM = ['Glühwein', 'Kinderpunsch', 'Maroni', 'Crêpe', 'Lebkuchen', 'Bratwurst']

function textOn(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return l > 0.6 ? '#0a0d13' : '#f3eee4'
}
function loadCustom(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? 'null')
    return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : DEFAULT_CUSTOM
  } catch {
    return DEFAULT_CUSTOM
  }
}
function saveCustom(v: string[]) {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

/** SVG wheel; segment i spans clockwise from 12 o'clock. */
function WheelSvg({ entries, rotation, winner, spinning }: { entries: Entry[]; rotation: number; winner: number | null; spinning: boolean }) {
  const R = 150
  const n = entries.length
  const seg = 360 / n
  const pt = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180
    return [R + r * Math.cos(a), R + r * Math.sin(a)]
  }
  return (
    <svg viewBox="-12 -12 324 324" className="h-full w-full overflow-visible" role="img" aria-label="Glücksrad">
      <circle cx={R} cy={R} r={R + 8} fill="#05070b" stroke="rgba(243,238,228,.16)" strokeWidth="2" />
      {/* rim lights */}
      {Array.from({ length: 24 }, (_, i) => {
        const [x, y] = pt(i * 15, R + 4)
        return <circle key={i} cx={x} cy={y} r="2.4" fill={i % 2 ? '#f6c552' : '#f3eee4'} opacity={spinning ? (i % 2 ? 1 : 0.35) : 0.75} />
      })}
      <g className="g-wheel" style={{ transform: `rotate(${rotation}deg)`, transformOrigin: `${R}px ${R}px` }}>
        {entries.map((e, i) => {
          const [x1, y1] = pt(i * seg, R - 6)
          const [x2, y2] = pt((i + 1) * seg, R - 6)
          const large = seg > 180 ? 1 : 0
          const mid = (i + 0.5) * seg
          const fg = textOn(e.color)
          const label = e.label.length > 13 ? e.label.slice(0, 12) + '…' : e.label
          const isWin = winner === i && !spinning
          // orient by where the label ends up on screen after the spin, so it's never upside down at rest
          const screen = (((mid + rotation) % 360) + 360) % 360
          const flip = screen > 180
          return (
            <g key={i}>
              <path
                d={n === 1 ? '' : `M${R} ${R} L${x1} ${y1} A${R - 6} ${R - 6} 0 ${large} 1 ${x2} ${y2} Z`}
                fill={e.color}
                stroke={isWin ? '#f3eee4' : '#05070b'}
                strokeWidth={isWin ? 5 : 2}
                strokeLinejoin="round"
              />
              <g transform={`rotate(${mid} ${R} ${R})`}>
                {/* radial label: reads outward on the right half of the screen, inward on the left half */}
                <text
                  x={R}
                  y={R - (R - 6) * 0.6}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${flip ? 90 : -90} ${R} ${R - (R - 6) * 0.6})`}
                  fill={fg}
                  fontSize={n > 8 ? 11 : 13}
                  fontWeight="800"
                  style={{ fontStretch: '80%', letterSpacing: '0.04em', textTransform: 'uppercase' }}
                >
                  {e.emoji ? `${e.emoji} ` : ''}
                  {label}
                </text>
              </g>
            </g>
          )
        })}
      </g>
      {/* hub */}
      <circle cx={R} cy={R} r="30" fill="#f3eee4" stroke="#05070b" strokeWidth="3" />
      <g transform={`translate(${R - 16} ${R - 16})`}>
        <path d="M16 2 30 16 16 30 2 16Z" fill="#0a0d13" />
        <path d="M16 2 30 16 16 16Z" fill="#3e9bf7" />
        <path d="M2 16 16 30 16 16Z" fill="#3e9bf7" />
      </g>
    </svg>
  )
}

export function WheelOfFortune() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const profiles = useApp((s) => s.profiles)
  const { balance, take, add } = useWallet()
  const [mode, setMode] = useState<Mode>('group')
  const [custom, setCustom] = useState<string[]>(loadCustom)
  const [draft, setDraft] = useState('')
  const [stake, setStake] = useState(10)
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState<number | null>(null)
  const [burst, setBurst] = useState(0)
  const pending = useRef<{ index: number; entries: Entry[]; mode: Mode; stake: number } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (stake > balance && !spinning) setStake(balance >= 5 ? 5 : 0)
  }, [balance, stake, spinning])

  const people = useMemo(
    () => Object.values(profiles).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [profiles],
  )
  const entries: Entry[] = useMemo(() => {
    if (mode === 'group') return people.map((p) => ({ label: p.display_name, color: p.color, emoji: p.emoji }))
    if (mode === 'custom') return custom.map((label, i) => ({ label, color: PALETTE[i % PALETTE.length] }))
    const niete = t('gamesNiete')
    return [
      { label: '×2', mult: 2, color: '#3e9bf7' },
      { label: niete, mult: 0, color: '#1c2230' },
      { label: '×½', mult: 0.5, color: '#f3eee4' },
      { label: '×3', mult: 3, color: '#f6c552' },
      { label: niete, mult: 0, color: '#283041' },
      { label: '×1', mult: 1, color: '#6db7ff' },
      { label: t('gamesJoker'), mult: 1, joker: true, color: '#ff3d2e' },
      { label: '×½', mult: 0.5, color: '#cfc8bb' },
    ]
  }, [mode, people, custom, t])

  const canSpin = entries.length >= 2 && !spinning && (mode !== 'prize' || (stake > 0 && stake <= balance))

  function finish() {
    const p = pending.current
    if (!p) return
    pending.current = null
    setSpinning(false)
    setWinner(p.index)
    setBurst((b) => b + 1)
    haptic([20, 40, 60])
    const e = p.entries[p.index]
    if (p.mode === 'group') toast(t('gamesPays', { name: e.label }), 'success', { ttl: 6000 })
    else if (p.mode === 'custom') toast(t('gamesWheelLanded', { name: e.label }), 'success')
    else {
      const payout = Math.floor(p.stake * (e.mult ?? 0))
      add(payout)
      const delta = payout - p.stake
      toast(e.joker ? t('gamesJokerWon') : t('gamesPrizeResult', { label: e.label, delta: delta > 0 ? `+${delta}` : String(delta) }), delta >= 0 ? 'success' : 'info')
    }
  }

  function spin() {
    if (!canSpin) {
      if (entries.length < 2) toast(t('gamesNeedTwo'), 'error')
      return
    }
    if (mode === 'prize' && !take(stake)) {
      toast(t('gamesNotEnough'), 'error')
      return
    }
    const index = pickIndex(entries.length)
    const reduced = prefersReducedMotion()
    pending.current = { index, entries, mode, stake }
    setWinner(null)
    setSpinning(true)
    setRotation((r) => spinTo(r, index, entries.length))
    haptic(10)
    timer.current = window.setTimeout(finish, reduced ? 60 : SPIN_MS + 80)
  }

  function addEntry() {
    const v = draft.trim().slice(0, 24)
    if (!v || custom.length >= 12) return
    const next = [...custom, v]
    setCustom(next)
    saveCustom(next)
    setDraft('')
    setWinner(null)
  }
  function removeEntry(i: number) {
    const next = custom.filter((_, j) => j !== i)
    setCustom(next)
    saveCustom(next)
    setWinner(null)
  }

  const modes: { id: Mode; label: string; icon: typeof Users }[] = [
    { id: 'group', label: t('gamesWheelGroup'), icon: Users },
    { id: 'custom', label: t('gamesWheelCustom'), icon: PenLine },
    { id: 'prize', label: t('gamesWheelPrize'), icon: Sparkles },
  ]
  const win = winner != null && !spinning ? entries[winner] : null

  return (
    <div className="grid items-start gap-8 @xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] @xl:gap-10">
      {/* wheel stage */}
      <div className="relative mx-auto w-full max-w-[420px]">
        <div className="relative aspect-square w-full">
          {/* pointer */}
          <div
            key={spinning ? 'spin' : 'rest'}
            className={`absolute left-1/2 top-[-6px] z-10 origin-top -translate-x-1/2 ${spinning && !prefersReducedMotion() ? 'g-pointer-spin' : ''}`}
            aria-hidden
          >
            <svg width="34" height="44" viewBox="0 0 34 44">
              <path d="M17 42 3 8a14 14 0 1 1 28 0Z" fill="#ff3d2e" stroke="#f3eee4" strokeWidth="2.5" />
              <circle cx="17" cy="13" r="4.5" fill="#f3eee4" />
            </svg>
          </div>
          <WheelSvg entries={entries.length ? entries : [{ label: '—', color: '#1c2230' }]} rotation={rotation} winner={winner} spinning={spinning} />
          <Confetti burst={burst} />
        </div>
        <div className="mt-5 flex min-h-[86px] flex-col items-center justify-center text-center" aria-live="polite">
          {spinning ? (
            <div className="font-condensed text-[0.9rem] tracking-[0.2em] text-muted">{t('gamesSpinning')}</div>
          ) : win ? (
            <div className="animate-pop">
              <div className="eyebrow !text-race-400">{mode === 'group' ? t('gamesWheelDesc') : t('gamesWheel')}</div>
              <div className="mt-2 font-display text-[clamp(1.8rem,7vw,2.6rem)]">
                {win.emoji ? `${win.emoji} ` : ''}
                {win.label}
              </div>
            </div>
          ) : (
            <div className="font-serif text-[1.15rem] text-muted">{t('gamesWheelDesc')}</div>
          )}
        </div>
      </div>

      {/* controls */}
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-1.5 rounded-full border border-paper/10 bg-ink-950 p-1.5" role="tablist">
          {modes.map((m) => {
            const Icon = m.icon
            const on = mode === m.id
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={on}
                disabled={spinning}
                onClick={() => {
                  setMode(m.id)
                  setWinner(null)
                }}
                className={`pressable flex min-h-12 items-center justify-center gap-1.5 rounded-full px-2 font-condensed text-[0.8rem] tracking-[0.1em] ${
                  on ? 'bg-paper text-ink-950' : 'text-muted hover:text-paper'
                }`}
              >
                <Icon size={16} strokeWidth={2.2} className="hidden shrink-0 @sm:block" />
                <span className="truncate">{m.label}</span>
              </button>
            )
          })}
        </div>

        {mode === 'group' && (
          <div>
            <div className="eyebrow mb-3">{t('gamesWheelDesc')}</div>
            {people.length >= 2 ? (
              <div className="flex flex-wrap gap-2">
                {people.map((p) => (
                  <span key={p.id} className="chip !min-h-11 !pl-1.5">
                    <Avatar profile={p} size={30} />
                    <span className="max-w-[9rem] truncate">{p.display_name}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="font-serif text-[1.1rem] text-muted">{t('gamesNeedTwo')}</p>
            )}
          </div>
        )}

        {mode === 'custom' && (
          <div>
            <div className="flex gap-2">
              <input
                className="input"
                value={draft}
                maxLength={24}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addEntry()}
                placeholder={t('gamesEntryPlaceholder')}
                aria-label={t('gamesAddEntry')}
              />
              <button type="button" onClick={addEntry} disabled={!draft.trim() || custom.length >= 12} className="btn-paper !px-5" aria-label={t('gamesAddEntry')}>
                <Plus size={20} strokeWidth={2.6} />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {custom.map((c, i) => (
                <span key={`${c}-${i}`} className="chip !min-h-11 !pr-1.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                  <span className="max-w-[10rem] truncate">{c}</span>
                  <button type="button" onClick={() => removeEntry(i)} disabled={spinning} className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-paper/10 hover:text-paper" aria-label={`${t('remove')}: ${c}`}>
                    <X size={15} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {mode === 'prize' && <StakePicker value={stake} onChange={setStake} balance={balance} disabled={spinning} />}

        <button type="button" data-testid="wheel-spin" onClick={spin} disabled={!canSpin} className="btn-primary w-full !min-h-16 text-[1.05rem]">
          {spinning ? t('gamesSpinning') : mode === 'prize' ? `${t('gamesSpin')} · ${stake}` : t('gamesSpin')}
        </button>
      </div>
    </div>
  )
}
