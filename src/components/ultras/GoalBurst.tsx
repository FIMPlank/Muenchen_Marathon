import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { drum, onUltra, prefersReducedMotion } from './events'
import { PixelLion } from './PixelLion'

const KEYS = ['ultrasGoal1', 'ultrasGoal2', 'ultrasGoal3'] as const

/** full-screen "TOOOOR!" celebration: flash, rays, roaring lion, big pixel text */
export function GoalBurst() {
  const t = useT()
  const [burst, setBurst] = useState<{ id: number; k: number } | null>(null)
  useEffect(() => {
    let id = 0
    let to: ReturnType<typeof setTimeout>
    const off = onUltra('goal', () => {
      id++
      setBurst({ id, k: id - 1 })
      drum('goal')
      clearTimeout(to)
      to = setTimeout(() => setBurst(null), 2500)
    })
    return () => {
      off()
      clearTimeout(to)
    }
  }, [])
  if (!burst) return null
  const reduced = prefersReducedMotion()
  return (
    <div className="lw-goal" key={burst.id} role="status" data-testid="goal-burst">
      {!reduced && <div className="lw-goal-flash" aria-hidden />}
      {!reduced && <div className="lw-goal-rays" aria-hidden />}
      <div className="lw-goal-body" style={reduced ? { animation: 'none' } : undefined}>
        <PixelLion size={128} celebrate />
        <div className="lw-goal-text">{t(KEYS[burst.k % KEYS.length])}</div>
        <div className="lw-goal-sub">{t('ultrasChoreo1')}</div>
      </div>
    </div>
  )
}
