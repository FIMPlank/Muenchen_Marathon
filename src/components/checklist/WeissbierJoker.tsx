import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { fxBurst, fxShake, vibrate } from '../cards/fx'
import { JokerIcon } from '../cards/sprites'
import '../cards/cards.css'
import { useT } from '../../i18n'
import { useApp, entriesFor } from '../../store/appStore'

/** München edition: state of the once-per-tour Weißbier joker for one brewery. */
export function useJoker(stopId: number) {
  const me = useApp((s) => s.me)
  const checklist = useApp((s) => s.checklist)
  const stops = useApp((s) => s.stops)
  const mine = me ? entriesFor(checklist, me.id) : []
  const hasMass = mine.some((c) => c.kind === 'mass' && c.stop_id === stopId)
  const wb = mine.filter((c) => c.kind === 'weissbier')
  const here = wb.filter((c) => c.stop_id === stopId).length
  const otherId = wb.find((c) => c.stop_id !== stopId && c.stop_id != null)?.stop_id ?? null
  const otherName = otherId != null ? (stops.find((s) => s.id === otherId)?.name ?? '') : ''
  return { hasMass, here, usedElsewhere: otherId != null, otherName, blocked: hasMass && here === 0 }
}

/** Holographic JOKER card with two glass slots (2 Weißbier replace this brewery's Maß, once per tour). */
export function WeissbierJoker({ stopId, compact = false }: { stopId: number; compact?: boolean }) {
  const t = useT()
  const addWeissbier = useApp((s) => s.addWeissbier)
  const removeWeissbier = useApp((s) => s.removeWeissbier)
  const j = useJoker(stopId)
  const ref = useRef<HTMLDivElement>(null)
  const prev = useRef(j.here)
  const [consume, setConsume] = useState(false)
  const disabled = j.usedElsewhere || j.blocked
  const reason = j.usedElsewhere ? t('muenchenRuleJokerUsed', { stop: j.otherName }) : j.blocked ? t('muenchenRuleJokerBlocked') : t('muenchenRuleWeissbierHint')

  // consumed animation once both glasses are down
  useEffect(() => {
    if (prev.current < 2 && j.here >= 2) {
      setConsume(true)
      const id = window.setTimeout(() => setConsume(false), 1000)
      prev.current = j.here
      return () => window.clearTimeout(id)
    }
    prev.current = j.here
  }, [j.here])

  // holo foil follows the pointer; on touch devices it follows device tilt (falls back to the CSS auto-shimmer)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const set = (x: number, y: number) => {
      el.style.setProperty('--mx', `${Math.max(0, Math.min(100, x))}%`)
      el.style.setProperty('--my', `${Math.max(0, Math.min(100, y))}%`)
    }
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      set(50 + (e.gamma / 45) * 50, 50 + ((e.beta - 40) / 45) * 50)
    }
    window.addEventListener('deviceorientation', tilt)
    return () => window.removeEventListener('deviceorientation', tilt)
  }, [])
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`)
    e.currentTarget.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`)
  }

  const tap = (k: number, ev: MouseEvent<HTMLButtonElement>) => {
    vibrate(k <= j.here ? 10 : [12, 24, 12])
    if (k <= j.here) removeWeissbier(stopId)
    else {
      const r = ev.currentTarget.getBoundingClientRect()
      fxBurst(r.left + r.width / 2, r.top + r.height / 2, ['#ffd24a', '#fff', '#f6e4a0'])
      if (k === 2) fxShake(150)
      addWeissbier(stopId)
    }
  }
  const used = j.here >= 2
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      data-testid={`checklist-weissbier-${stopId}`}
      data-count={j.here}
      data-disabled={disabled}
      data-used={used}
      aria-disabled={disabled}
      className={`fb fb-joker ${consume ? 'fb-consume' : ''}`}
    >
      <div className="shrink-0">
        <JokerIcon size={compact ? 36 : 44} />
      </div>
      <div className="min-w-[6.5rem] flex-1 basis-[6.5rem]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[1.05rem] text-white" style={{ textShadow: '2px 2px 0 #ff4f8b' }}>{t('fieberJoker')}</span>
          <span className="fb-tag font-condensed">{used ? t('fieberJokerConsumed') : disabled && j.usedElsewhere ? t('fieberJokerConsumed') : t('fieberJokerReady')}</span>
        </div>
        <div className="font-condensed text-[0.66rem] tracking-[0.12em] text-[#f4ead2]/80">{t('muenchenRuleWeissbier')}</div>
        {(!compact || disabled) && <div className="mt-0.5 font-serif text-[0.9rem] leading-tight text-[#f4ead2]/90">{reason}</div>}
      </div>
      <div className="ml-auto flex shrink-0 gap-1.5">
        {[1, 2].map((k) => (
          <button
            key={k}
            data-testid={`checklist-weissbier-${stopId}-${k}`}
            aria-pressed={j.here >= k}
            aria-label={`${t('muenchenRuleWeissbierGlass', { n: k })}`}
            disabled={disabled && j.here < k}
            onClick={(e) => tap(k, e)}
            className="fb-glass"
          >
            <GlassIcon filled={j.here >= k} />
          </button>
        ))}
      </div>
    </div>
  )
}

function GlassIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="26" height="30" viewBox="0 0 13 15" shapeRendering="crispEdges" aria-hidden>
      <rect x="2" y="1" width="9" height="12" fill="#f4ead2" fillOpacity={filled ? 0 : 0.18} stroke="#f4ead2" strokeWidth="1" />
      {filled && <rect x="3" y="4" width="7" height="8" fill="#ffd24a" />}
      {filled && <rect x="3" y="2" width="7" height="2" fill="#fff" />}
      <rect x="4" y="13" width="5" height="1" fill="#f4ead2" />
    </svg>
  )
}
