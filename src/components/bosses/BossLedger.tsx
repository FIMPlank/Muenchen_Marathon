import { useMemo } from 'react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { computeBoss } from '../../hooks/useBoss'

/** Boss-Bilanz: defeated bosses + who landed the final hit */
export function BossLedger() {
  const t = useT()
  const stops = useApp((s) => s.stops)
  const profiles = useApp((s) => s.profiles)
  const checklist = useApp((s) => s.checklist)
  const photos = useApp((s) => s.photos)
  const rows = useMemo(
    () => [...stops].sort((a, b) => a.order - b.order).map((s) => ({ stop: s, b: computeBoss(s, profiles, checklist, photos) })),
    [stops, profiles, checklist, photos],
  )
  const done = rows.filter((r) => r.b.defeated)
  return (
    <div className="mt-8" data-testid="boss-ledger">
      <div className="eyebrow mb-3">{t('bossLedger')} · {done.length}/{rows.length}</div>
      {done.length === 0 ? (
        <p className="font-serif text-[1.02rem] text-muted">{t('bossLedgerNone')}</p>
      ) : (
        <ul className="surface-raised divide-y divide-paper/[0.07] overflow-hidden">
          {done.map(({ stop, b }) => (
            <li key={stop.id} className="px-4 py-3">
              <div className="font-display text-[1rem]">{b.boss.name}</div>
              <div className="mt-0.5 text-[0.85rem] text-muted">
                {t('bossFinalHit', { name: b.finisher?.name ?? '—' })} · {t('bossLoot', { loot: b.boss.loot })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
