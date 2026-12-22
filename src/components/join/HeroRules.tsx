import { useT } from '../../i18n'
import { SEED_STOPS } from '../../data/stops'
import { useApp } from '../../store/appStore'

/** "Reglement": three numbered race rules, editorial serif list. */
export function HeroRules({ className = '' }: { className?: string }) {
  const t = useT()
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const finish = [...SEED_STOPS].sort((a, b) => b.order - a.order)[0]
  const rules = cbc
    ? [
        { k: t('cbcRule1'), v: t('cbcRule1Hint') },
        { k: t('cbcRule2'), v: t('cbcRule2Hint') },
        { k: t('cbcRule3'), v: t('cbcRule3Hint') },
      ]
    : muc
    ? [
        { k: t('gluehwein'), v: t('gluehweinHint') },
        { k: t('muenchenJokerTitle'), v: t('muenchenJokerHint') },
        { k: t('treats'), v: t('treatPresets').split(',').slice(0, 4).join(' · ') + ' …' },
      ]
    : [
        { k: t('gluehwein'), v: t('gluehweinHint') },
        { k: t('treats'), v: t('treatPresets').split(',').slice(0, 4).join(' · ') + ' …' },
        { k: t('joinStatFinish'), v: `${finish.name.replace('ZIEL: ', '')}, ${finish.subtitle}` },
      ]
  return (
    <ol className={`space-y-0 ${className}`}>
      {rules.map((r, i) => (
        <li key={r.k} className="stagger flex gap-5 border-t border-paper/[0.08] py-4 first:border-t-0" style={{ ['--i' as string]: 4 + i }}>
          <span className="numeral pt-1 text-[0.85rem] text-race-500">{String(i + 1).padStart(2, '0')}</span>
          <div className="min-w-0">
            <div className="font-condensed text-[0.92rem] tracking-[0.14em]">{r.k}</div>
            <div className="mt-1 font-serif text-[1.12rem] leading-snug text-muted">{r.v}</div>
          </div>
        </li>
      ))}
    </ol>
  )
}
