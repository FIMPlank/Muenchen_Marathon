import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { NAV, navIcon } from './nav'

/** Mobile bottom dock. Active tab: race-red marker + paper label. */
export function TabBar() {
  const t = useT()
  const tab = useApp((s) => s.tab)
  const setTab = useApp((s) => s.setTab)
  const edition = useApp((s) => s.edition)
  return (
    <nav className="relative z-[1000] px-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 10px)' }} aria-label="Navigation">
      <div className="chrome mx-auto grid max-w-md grid-cols-5 rounded-[1.4rem] p-1">
        {NAV.map((x) => {
          const active = tab === x.id
          const Icon = navIcon(x, edition)
          return (
            <button
              key={x.id}
              onClick={() => {
                if (!active) navigator.vibrate?.(8)
                setTab(x.id)
              }}
              aria-current={active ? 'page' : undefined}
              data-testid={`tab-${x.id}`}
              className={`pressable relative flex h-[62px] flex-col items-center justify-center gap-1.5 rounded-[1.1rem] ${active ? 'bg-paper/[0.07] text-paper' : 'text-faint'}`}
            >
              <span className={`absolute top-1.5 h-[3px] rounded-full bg-race-500 transition-all duration-300 ${active ? 'w-6 opacity-100' : 'w-0 opacity-0'}`} aria-hidden />
              <Icon size={22} strokeWidth={active ? 2.3 : 1.8} />
              <span className="max-w-full truncate px-0.5 font-condensed text-[0.64rem] tracking-[0.05em]">{t(x.label)}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
