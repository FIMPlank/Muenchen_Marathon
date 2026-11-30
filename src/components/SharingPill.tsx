import { useT } from '../i18n'
import { useApp } from '../store/appStore'

/** LIVE / PAUSE pill (opens settings). Rendered exactly once (header or rail). */
export function SharingPill({ wide = false }: { wide?: boolean }) {
  const t = useT()
  const sharing = useApp((s) => s.sharing)
  const open = useApp((s) => s.setSettingsOpen)
  return (
    <button
      onClick={() => open(true)}
      data-testid="sharing-chip"
      aria-label={sharing ? t('sharingOn') : t('sharingOff')}
      className={`pressable flex h-10 items-center gap-2 rounded-full border px-3.5 font-condensed text-[0.74rem] tracking-[0.14em] ${
        sharing ? 'border-sky-400/40 bg-sky-500/10 text-sky-300' : 'border-paper/15 bg-paper/5 text-muted'
      } ${wide ? 'w-full justify-center' : ''}`}
    >
      <span className="relative flex h-2 w-2">
        {sharing && <span className="absolute inset-0 animate-ping rounded-full bg-sky-400 opacity-70" />}
        <span className={`relative h-2 w-2 rounded-full ${sharing ? 'bg-sky-400' : 'bg-faint'}`} />
      </span>
      {sharing ? 'Live' : 'Pause'}
    </button>
  )
}
