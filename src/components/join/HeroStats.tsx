import { useT } from '../../i18n'
import { SEED_BREWERIES, SEED_STOPS } from '../../data/stops'
import { useApp } from '../../store/appStore'
import { config } from '../../config'
import { courseKm, formatKm } from '../../lib/brand'
import { Stat } from '../ui/Stat'

/** 2×2 (phone) / 4-up (wide) race facts separated by hairlines. */
export function HeroStats({ className = '' }: { className?: string }) {
  const t = useT()
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const stops = muc ? SEED_BREWERIES : SEED_STOPS
  const km = courseKm(stops)
  const stats = cbc
    ? [
        { value: 7, label: t('cbcStatStages'), tone: 'paper' as const },
        { value: 1, label: t('cbcStatClimb'), tone: 'sky' as const },
        { value: '7+', label: t('cbcStatCafe'), tone: 'race' as const },
        { value: 5, label: t('cbcStatJerseys'), tone: 'gold' as const },
      ]
    : [
    { value: stops.length - 1 + (muc ? 1 : 0), label: t('joinStatCheckpoints'), tone: 'paper' as const },
    { value: `~${formatKm(km, 0)}`, label: t('joinStatKm'), tone: 'sky' as const },
    { value: muc ? 3 : config.treatGoal, label: t('joinStatTreats'), tone: 'paper' as const },
    { value: 1, label: t('joinStatFinish'), tone: 'race' as const },
  ]
  return (
    <div className={`@container ${className}`}>
    <dl className="grid grid-cols-2 border-t border-paper/[0.08] @xl:grid-cols-4">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={`stagger border-paper/[0.08] py-4 @xl:border-b-0 @xl:py-5 ${i < 2 ? 'border-b' : ''} ${i % 2 ? 'border-l pl-5' : ''} ${i === 2 ? '@xl:border-l @xl:pl-5' : ''}`}
          style={{ ['--i' as string]: 4 + i }}
        >
          <Stat value={s.value} label={s.label} tone={s.tone} />
        </div>
      ))}
    </dl>
    </div>
  )
}
