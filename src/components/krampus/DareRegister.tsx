import { useT, useAgo } from '../../i18n'
import { useApp } from '../../store/appStore'
import { Avatar } from '../Avatar'
import { SectionHeader } from '../ui/SectionHeader'
import { KrampusButton } from './KrampusButton'

/** "Strafregister": all dares, open/served — shown in Standings */
export function DareRegister({ index = '04' }: { index?: string }) {
  const t = useT()
  const ago = useAgo()
  const dares = useApp((s) => s.dares)
  const profiles = useApp((s) => s.profiles)
  const active = useApp((s) => s.krampusActive)
  const list = Object.values(dares).sort((a, b) => b.created_at.localeCompare(a.created_at))
  if (!active && !list.length) return null
  return (
    <section className="mt-12" data-testid="dare-register">
      <SectionHeader index={index} kicker={t('krampusBadge')} title={t('krampusRegister')} lead={t('krampusRegisterLead')} />
      <div className="mt-5">
        <KrampusButton variant="wide" />
      </div>
      {list.length === 0 ? (
        <p className="mt-6 font-serif text-[1.15rem] text-muted">{t('krampusRegisterEmpty')}</p>
      ) : (
        <ul className="surface mt-5 divide-y divide-paper/[0.07] overflow-hidden">
          {list.map((d) => {
            const from = profiles[d.from_user]
            const to = profiles[d.to_user]
            return (
              <li key={d.id} className="flex items-start gap-3 px-4 py-3.5">
                <div className="flex shrink-0 -space-x-2 pt-0.5">
                  {from && <Avatar profile={from} size={30} />}
                  {to && <Avatar profile={to} size={30} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-condensed text-[0.72rem] tracking-[0.12em] text-muted">
                    {from?.display_name ?? '?'} → {to?.display_name ?? '?'} · {ago(d.created_at)}
                  </div>
                  <div className="mt-1 text-[0.98rem] leading-snug text-paper">{d.text}</div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 font-condensed text-[0.62rem] tracking-[0.14em] ${d.done_at ? 'bg-sky-500/15 text-sky-300' : 'bg-race-500 text-white'}`}>
                  {d.done_at ? t('krampusDone') : t('krampusOpen')}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
