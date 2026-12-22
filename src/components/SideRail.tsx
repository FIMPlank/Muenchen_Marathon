import { useEffect } from 'react'
import { Info, Settings, ShieldCheck } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { bibNumbers } from '../lib/brand'
import { Mark, Wordmark } from './brand/Wordmark'
import { RaceBib } from './brand/RaceBib'
import { Avatar } from './Avatar'
import { SharingPill } from './SharingPill'
import { NAV, navIcon } from './nav'
import { KrampusButton } from './krampus/KrampusButton'
import { KrampusBadge } from './krampus/KrampusBadge'
import { useKrampusRole } from './krampus/useKrampusRole'

/**
 * Tablet/desktop navigation rail.
 *  md (96px):  monogram · icon nav · live pill · avatar
 *  xl (272px): wordmark · numbered nav (01 STRECKE) · your race bib · live pill
 */
export function SideRail() {
  const t = useT()
  const tab = useApp((s) => s.tab)
  const setTab = useApp((s) => s.setTab)
  const me = useApp((s) => s.me)
  const profiles = useApp((s) => s.profiles)
  const open = useApp((s) => s.setSettingsOpen)
  const bib = me ? bibNumbers(profiles)[me.id] : undefined
  const edition = useApp((s) => s.edition)
  const cbc = edition === 'costablanca'
  const { iAmKrampus } = useKrampusRole()
  useAdminHash()

  return (
    <aside
      className="relative z-[1000] flex h-full shrink-0 flex-col border-r border-paper/[0.08] bg-ink-950/80 backdrop-blur-xl"
      style={{ width: 'var(--rail-w)', paddingTop: 'calc(var(--safe-top) + 22px)', paddingBottom: 22 }}
    >
      <div className="flex justify-center px-5 xl:justify-start">
        <span className="xl:hidden"><Mark size={42} /></span>
        <Wordmark variant="rail" className="hidden xl:flex" />
      </div>

      <nav className="mt-10 flex flex-col gap-1.5 px-3 xl:px-4" aria-label="Navigation">
        {NAV.map((x) => {
          const active = tab === x.id
          const Icon = navIcon(x, edition)
          return (
            <button
              key={x.id}
              onClick={() => setTab(x.id)}
              aria-current={active ? 'page' : undefined}
              data-testid={`tab-${x.id}`}
              className={`pressable group relative flex flex-col items-center gap-1.5 rounded-2xl py-3 xl:flex-row xl:gap-4 xl:px-4 xl:py-3.5 ${
                active ? 'bg-paper text-ink-950' : 'text-muted hover:bg-paper/[0.05] hover:text-paper'
              }`}
            >
              <span className={`hidden numeral text-[0.78rem] xl:block ${active ? 'text-race-600' : 'text-faint'}`}>{x.index}</span>
              <Icon size={22} strokeWidth={active ? 2.3 : 1.8} />
              <span className="font-condensed text-[0.66rem] tracking-[0.12em] xl:text-[0.92rem]">{t(x.label)}</span>
              {active && <span className="absolute -left-3 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-race-500 xl:-left-4" aria-hidden />}
            </button>
          )
        })}
        {cbc && (
          <button
            onClick={() => setTab('info')}
            aria-current={tab === 'info' ? 'page' : undefined}
            data-testid="tab-info"
            className={`pressable group relative flex flex-col items-center gap-1.5 rounded-2xl py-3 xl:flex-row xl:gap-4 xl:px-4 xl:py-3.5 ${
              tab === 'info' ? 'bg-paper text-ink-950' : 'text-muted hover:bg-paper/[0.05] hover:text-paper'
            }`}
          >
            <span className={`hidden numeral text-[0.78rem] xl:block ${tab === 'info' ? 'text-race-600' : 'text-faint'}`}>06</span>
            <Info size={22} strokeWidth={tab === 'info' ? 2.3 : 1.8} />
            <span className="font-condensed text-[0.66rem] tracking-[0.12em] xl:text-[0.92rem]">{t('cbcInfoLink')}</span>
          </button>
        )}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-3 px-3 xl:items-stretch xl:px-5">
        {iAmKrampus && (
          <>
            <div className="hidden w-full xl:block">
              <KrampusButton variant="wide" testId="krampus-send-dare" />
            </div>
            <div className="xl:hidden">
              <KrampusButton variant="icon" />
            </div>
          </>
        )}
        {iAmKrampus && <KrampusBadge className="hidden self-start xl:inline-flex" />}
        {me && (
          <button onClick={() => open(true)} className="pressable hidden w-full text-left xl:block" aria-label={t('settings')}>
            <RaceBib profile={me} bib={bib} size="sm" />
          </button>
        )}
        <SharingPill wide />
        {me && (
          <button onClick={() => open(true)} aria-label={t('settings')} className="pressable rounded-full p-1 xl:hidden">
            <Avatar profile={me} size={42} />
          </button>
        )}
        <div className="flex flex-col items-center gap-1 xl:flex-row xl:justify-center xl:gap-4">
          <button onClick={() => open(true)} className="pressable hidden items-center justify-center gap-2 rounded-full py-2 font-condensed text-[0.75rem] tracking-[0.14em] text-faint hover:text-paper xl:flex">
            <Settings size={15} /> {t('settings')}
          </button>
          <button
            onClick={() => setTab('admin')}
            aria-current={tab === 'admin' ? 'page' : undefined}
            aria-label={t('adminTitle')}
            className={`pressable flex items-center justify-center gap-2 rounded-full px-2 py-2 font-condensed text-[0.75rem] tracking-[0.14em] hover:text-paper ${tab === 'admin' ? 'text-race-400' : 'text-faint'}`}
          >
            <ShieldCheck size={15} /> <span className="hidden xl:inline">{t('adminTitle')}</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

/** open the admin tab when the URL hash is #admin (works with the rail or the mobile header) */
export function useAdminHash() {
  useEffect(() => {
    const go = () => location.hash === '#admin' && useApp.getState().setTab('admin')
    go()
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [])
}
