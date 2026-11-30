import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { useT } from '../../i18n'
import type { Stop } from '../../lib/backend/types'
import type { StopStatus } from '../../store/appStore'
import { lookFor, type Rarity } from './palette'
import { BrewerySprite } from './sprites'
import { fxBurst, fxShake, vibrate } from './fx'
import './cards.css'

const two = (n: number) => String(n).padStart(2, '0')
const RARITY_KEY = { common: 'fieberRarityCommon', rare: 'fieberRarityRare', epic: 'fieberRarityEpic', legendary: 'fieberRarityLegendary' } as const satisfies Record<Rarity, string>

/** The playing card itself (front + lozenge back, 3D flip). No buttons inside. */
export function CardFace({ stop, total, status, has, faceUp = false, justTicked = false, spin = false, fan }: { stop: Stop; total: number; status: StopStatus; has: boolean; faceUp?: boolean; justTicked?: boolean; spin?: boolean; fan?: number }) {
  const t = useT()
  const look = lookFor(stop, total)
  const flipped = status === 'upcoming' && !has && !faceUp
  const name = stop.name.replace(/^ZIEL:\s*/i, '')
  const style = fan != null ? ({ ['--fan' as string]: `${fan}deg` } as CSSProperties) : undefined
  return (
    <div className="fb-wrap" data-current={status === 'current'} data-fan={fan != null ? '' : undefined} style={style}>
      <div className={`fb-card ${spin ? 'fb-spin' : ''}`} data-flipped={flipped}>
        <div className="fb-face fb-front">
          <div className="fb-top font-condensed">
            <span className="fb-no">{two(stop.order)}/{two(total)}</span>
            <span className="fb-rarity" data-r={look.rarity}>{t(RARITY_KEY[look.rarity])}</span>
          </div>
          <div className="fb-art">
            <BrewerySprite look={look} />
          </div>
          <div className="fb-name font-display">{name}</div>
          <div className="fb-stats font-condensed">
            <div className="fb-stat">
              <span>{t('fieberThirst')}</span>
              <b>+2</b>
            </div>
            <div className="fb-stat">
              <span>{t('fieberCozy')}</span>
              <span className="fb-pips" aria-label={String(look.cozy)}>
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i} className={i < look.cozy ? 'on' : ''} />
                ))}
              </span>
            </div>
          </div>
          {look.rarity === 'legendary' && <span className="fb-sheen" />}
          {has && (
            <span className="fb-stamp font-display" data-new={justTicked}>
              {t('fieberCleared')}
            </span>
          )}
        </div>
        <div className="fb-face fb-back">
          <span className="fb-back-no font-display">{two(stop.order)}</span>
          <span className="fb-back-q font-condensed">{name}</span>
        </div>
      </div>
    </div>
  )
}

/**
 * A brewery as a collectible card with its Maß button underneath.
 * Ticking the Maß: 3D flip/spin, pixel burst, screen shake, floating "+2 DURST!", haptics.
 */
export function BreweryCard({
  stop,
  total,
  status,
  has,
  onToggle,
  onOpen,
  toggleTestId,
  faceUp = false,
  fan,
  children,
  big = false,
}: {
  stop: Stop
  total: number
  status: StopStatus
  has: boolean
  onToggle: () => void
  onOpen?: () => void
  toggleTestId: string
  faceUp?: boolean
  fan?: number
  children?: ReactNode
  big?: boolean
}) {
  const t = useT()
  const look = lookFor(stop, total)
  const [justTicked, setJustTicked] = useState(false)
  const [spin, setSpin] = useState(false)
  const [floats, setFloats] = useState<number[]>([])
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((x) => window.clearTimeout(x)), [])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  const tap = (e: MouseEvent<HTMLButtonElement>) => {
    if (!has) {
      const r = e.currentTarget.getBoundingClientRect()
      const id = Date.now()
      fxBurst(r.left + r.width / 2, r.top + r.height / 2, [look.accent, look.light, '#ffd24a', '#ff4f8b', '#7cf2c8'])
      fxShake(150)
      vibrate([18, 30, 18, 30, 60])
      setFloats((f) => [...f, id])
      later(() => setFloats((f) => f.filter((x) => x !== id)), 1150)
      setJustTicked(true)
      setSpin(status !== 'upcoming' || faceUp)
      later(() => {
        setJustTicked(false)
        setSpin(false)
      }, 900)
    } else vibrate(12)
    onToggle()
  }

  const face = <CardFace stop={stop} total={total} status={status} has={has} faceUp={faceUp} justTicked={justTicked} spin={spin} fan={fan} />
  return (
    <div className={`fb fb-cell ${big ? 'fb-big' : ''}`}>
      {onOpen ? (
        <button className="fb-hit" onClick={onOpen} aria-label={stop.name}>
          {face}
        </button>
      ) : (
        face
      )}
      <div className="relative">
        {floats.map((id) => (
          <span key={id} className="fb-float font-display" aria-hidden>
            {t('fieberPlusThirst')}
          </span>
        ))}
        <button data-testid={toggleTestId} aria-pressed={has} aria-label={`${t('muenchenRuleMass')} – ${stop.name}`} onClick={tap} className="fb-btn font-display">
          {has ? (
            <>
              <Check size={20} strokeWidth={4} /> {t('fieberDrunk')}
            </>
          ) : (
            <>{t('fieberDrink')}</>
          )}
        </button>
      </div>
      {children}
    </div>
  )
}

/** tiny card thumbnail for matrices / next-stop panels */
export function MiniCard({ stop, total, state = 'ok', className = '' }: { stop: Stop; total: number; state?: 'ok' | 'no' | 'joker' | 'ci'; className?: string }) {
  const look = lookFor(stop, total)
  return (
    <span className={`fb-mini ${className}`} data-s={state} aria-hidden>
      {state !== 'no' && <BrewerySprite look={look} />}
      {state === 'ok' && <span className="mk"><Check size={10} strokeWidth={4} /></span>}
    </span>
  )
}
