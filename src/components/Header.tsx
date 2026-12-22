import { Info, WifiOff } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { Avatar } from './Avatar'
import { Wordmark } from './brand/Wordmark'
import { SharingPill } from './SharingPill'
import { KrampusButton } from './krampus/KrampusButton'
import { useAdminHash } from './SideRail'

/** Mobile top bar (the rail replaces it on ≥768px). */
export function Header() {
  const me = useApp((s) => s.me)
  const open = useApp((s) => s.setSettingsOpen)
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const tab = useApp((s) => s.tab)
  const setTab = useApp((s) => s.setTab)
  const t = useT()
  useAdminHash()
  return (
    <header className="relative z-[1000] px-3 pb-2" style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}>
      <div className="chrome flex h-[58px] items-center gap-2 rounded-[1.3rem] pl-3 pr-1.5">
        <Wordmark className="min-w-0 flex-1" />
        {cbc && (
          <button
            onClick={() => setTab('info')}
            aria-label={t('cbcInfoLink')}
            aria-current={tab === 'info' ? 'page' : undefined}
            data-testid="tab-info"
            className={`pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tab === 'info' ? 'bg-paper text-ink-950' : 'text-paper'}`}
          >
            <Info size={22} strokeWidth={2} />
          </button>
        )}
        <KrampusButton variant="icon" testId="krampus-send-dare" />
        <SharingPill />
        {me && (
          <button onClick={() => open(true)} aria-label={t('settings')} className="pressable rounded-full p-1">
            <Avatar profile={me} size={38} />
          </button>
        )}
      </div>
      <ConnectionBanner />
    </header>
  )
}

export function ConnectionBanner() {
  const t = useT()
  const online = useApp((s) => s.online)
  const realtime = useApp((s) => s.realtime)
  if (!online)
    return (
      <div className="mt-2 flex animate-fade-in items-center justify-center gap-2 rounded-2xl bg-race-600 px-3 py-2 text-[0.88rem] font-semibold text-white" data-testid="offline-banner">
        <WifiOff size={16} /> <span className="font-condensed tracking-[0.12em]">{t('offline')}</span>
        <span className="font-normal opacity-90">· {t('offlineHint')}</span>
      </div>
    )
  if (realtime === 'disconnected')
    return <div className="mt-2 animate-fade-in rounded-2xl border border-gold-400/30 bg-gold-700/30 px-3 py-1.5 text-center text-[0.84rem] font-semibold text-gold-200">{t('realtimeDisconnected')}</div>
  return null
}
