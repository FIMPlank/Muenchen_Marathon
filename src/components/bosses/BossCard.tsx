/**
 * Boss encounter frame (Fiebertraum arcade look). Always a dark panel, so it reads the same in
 * Fiebertraum, Bierzelt and Löwen-Modus.  full: kicker → quote → name → stage (sprite + speech) → HP → loot.
 * compact: one bestiary row (48 px sprite).
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { BossCardProps } from '../../lib/bosses'
import { usePrefersReducedMotion } from '../sprites/pixel'
import { BossSprite } from './BossSprite'
import './bosses.css'

function useTypewriter(text: string | null, reduced: boolean) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!text) {
      setN(0)
      return
    }
    if (reduced) {
      setN(text.length)
      return
    }
    setN(0)
    let i = 0
    const id = setInterval(() => {
      i++
      setN(i)
      if (i >= text.length) clearInterval(id)
    }, 24)
    return () => clearInterval(id)
  }, [text, reduced])
  return n
}

/** Flags a damage flash for ~0.7 s whenever hp drops. */
function useHpLoss(hp: number) {
  const prev = useRef(hp)
  const [loss, setLoss] = useState<{ from: number; to: number } | null>(null)
  useEffect(() => {
    if (hp < prev.current) {
      setLoss({ from: prev.current, to: hp })
      const t = setTimeout(() => setLoss(null), 750)
      prev.current = hp
      return () => clearTimeout(t)
    }
    prev.current = hp
  }, [hp])
  return loss
}

function HpBar({ hp, maxHp, defeated, mini, loss }: { hp: number; maxHp: number; defeated: boolean; mini?: boolean; loss: { from: number; to: number } | null }) {
  const segs = Math.max(1, Math.min(mini ? 10 : 20, maxHp))
  const scale = (v: number) => (maxHp > 0 ? Math.ceil((Math.max(0, v) / maxHp) * segs) : 0)
  const filled = hp <= 0 ? 0 : scale(hp)
  const lossFrom = loss ? scale(loss.from) : 0
  const ratio = maxHp > 0 ? hp / maxHp : 0
  const tone = defeated || hp <= 0 ? 'out' : ratio > 0.6 ? 'hi' : ratio > 0.3 ? 'mid' : 'low'
  return (
    <div
      className={`bc-hp bc-hp-${tone}${mini ? ' bc-hp-mini' : ''}`}
      data-testid="boss-hp"
      role="progressbar"
      aria-label="HP"
      aria-valuemin={0}
      aria-valuemax={maxHp}
      aria-valuenow={Math.max(0, hp)}
    >
      <div className="bc-pips" style={{ ['--segs' as string]: segs }}>
        {Array.from({ length: segs }, (_, i) => (
          <i key={i} className={i < filled ? 'on' : loss && i < lossFrom ? 'lost' : ''} />
        ))}
      </div>
      {!mini && (
        <span className="bc-hp-num">
          HP {Math.max(0, hp)}/{maxHp}
        </span>
      )}
    </div>
  )
}

export function BossCard({ boss, kicker, hp, maxHp, mood, speech, variant = 'full', onClick, className }: BossCardProps) {
  const reduced = usePrefersReducedMotion()
  const loss = useHpLoss(hp)
  const typed = useTypewriter(variant === 'full' ? speech : null, reduced)
  const defeated = mood === 'defeated'
  const clickProps = onClick
    ? {
        onClick,
        role: 'button' as const,
        tabIndex: 0,
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onClick()
          }
        },
      }
    : {}
  const cls = [
    'bc',
    variant === 'compact' ? 'bc-compact' : 'bc-full',
    boss.final ? 'bc-final' : '',
    `bc-${mood}`,
    loss ? 'bc-hit' : '',
    onClick ? 'bc-click' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (variant === 'compact') {
    return (
      <div className={cls} data-testid={`boss-card-${boss.id}`} {...clickProps}>
        <div className="bc-c-sprite">
          <BossSprite id={boss.id} mood={mood} size={48} />
        </div>
        <div className="bc-c-body">
          <div className="bc-kicker">{kicker}</div>
          <div className="bc-name">{boss.name}</div>
          <div className="bc-c-sub">„{boss.subtext}“</div>
          <HpBar hp={hp} maxHp={maxHp} defeated={defeated} mini loss={loss} />
        </div>
        {defeated ? (
          <span className="bc-tag-won">BESIEGT</span>
        ) : boss.final ? (
          <span className="bc-tag-final">FINAL</span>
        ) : null}
      </div>
    )
  }

  const bubble = speech ? speech : null
  return (
    <div className={cls} data-testid={`boss-card-${boss.id}`} {...clickProps}>
      <div className="bc-kicker">
        <i className="bc-blip" aria-hidden />
        {kicker}
      </div>
      <blockquote className="bc-quote">
        <span aria-hidden className="bc-q bc-q-open">„</span>
        {boss.subtext}
        <span aria-hidden className="bc-q bc-q-close">“</span>
      </blockquote>
      <h3 className="bc-name">{boss.name}</h3>

      <div className="bc-stage">
        {boss.final && <span className="bc-final-tag">FINAL BOSS</span>}
        <div className="bc-beam" aria-hidden />
        <div className="bc-floor" aria-hidden />
        <div className="bc-sprite">
          <div className="bc-shadow" aria-hidden />
          <BossSprite id={boss.id} mood={mood} size={220} />
          {defeated && <div className="bc-stamp">BESIEGT!</div>}
        </div>
        <div className="bc-speech-zone">
          {bubble && (
            <div className="bc-bubble" key={bubble} role="status">
              <i className="bc-tail" aria-hidden />
              <span>{bubble.slice(0, typed)}</span>
              <span className="bc-rest">{bubble.slice(typed)}</span>
            </div>
          )}
        </div>
        <div className="bc-scan" aria-hidden />
      </div>

      <HpBar hp={hp} maxHp={maxHp} defeated={defeated} loss={loss} />

      {defeated && (
        <div className="bc-loot">
          <span className="bc-loot-k">LOOT:</span> <span className="bc-loot-v">{boss.loot}</span>
        </div>
      )}
    </div>
  )
}

export default BossCard
