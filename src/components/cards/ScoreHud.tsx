import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import './cards.css'

export function useCountUp(target: number, ms = 700) {
  const [v, setV] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    const start = from.current
    if (start === target) return
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms)
      const e = 1 - Math.pow(1 - k, 3)
      const val = Math.round(start + (target - start) * e)
      from.current = val
      setV(val)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

/** Arcade score counter + combo multiplier + level/XP bar through the breweries. */
export function ScoreHud({ points, done, total, combo }: { points: number; done: number; total: number; combo: number }) {
  const t = useT()
  const shown = useCountUp(points)
  const [bump, setBump] = useState(0)
  const prevCombo = useRef(combo)
  useEffect(() => {
    if (combo > prevCombo.current) setBump((b) => b + 1)
    prevCombo.current = combo
  }, [combo])
  const max = done >= total
  return (
    <div className="fb fb-hud" data-testid="fieber-hud">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-condensed text-[0.7rem] tracking-[0.24em] text-[#7cf2c8]">{t('fieberScore')}</div>
          <div className="fb-score font-display" aria-label={`${points}`}>{String(shown).padStart(5, '0')}</div>
        </div>
        <div className="text-right">
          <div className="font-condensed text-[0.7rem] tracking-[0.24em] text-[#ff4f8b]">{t('fieberCombo')}</div>
          <div key={bump} className={`fb-combo font-display ${bump ? 'bump' : ''}`} style={{ opacity: combo >= 2 ? 1 : 0.4 }}>
            x{Math.max(1, combo)}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="font-display text-[1rem] text-[#ffd24a]" style={{ textShadow: '2px 2px 0 #000' }}>
          {t('fieberLevel')} {done}
        </span>
        <div className="fb-xp flex-1" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total} aria-label="XP">
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < done ? 'on' : i === done ? 'cur' : ''} />
          ))}
        </div>
        <span className="font-condensed text-[0.72rem] tracking-[0.16em] text-[#f4ead2]">{max ? t('fieberMax') : `${done}/${total}`}</span>
      </div>
    </div>
  )
}
