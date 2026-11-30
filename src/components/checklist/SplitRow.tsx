import { Check, Flag, MapPin, Wine } from 'lucide-react'
import { useT } from '../../i18n'
import type { Stop } from '../../lib/backend/types'
import type { StopStatus } from '../../store/appStore'
import { clock } from '../../lib/brand'

/** One checkpoint on the split sheet: CP number · name · split time · Glühwein toggle. */
export function SplitRow({
  stop,
  status,
  isFinish,
  has,
  checked,
  split,
  onOpen,
  onToggle,
}: {
  stop: Stop
  status: StopStatus
  isFinish: boolean
  has: boolean
  checked: boolean
  split: string | null
  onOpen: () => void
  onToggle: () => void
}) {
  const t = useT()
  const current = status === 'current'
  const done = status === 'done'
  return (
    <li className={`relative flex items-center gap-3 py-3.5 pl-4 pr-3 sm:gap-5 sm:pl-6 sm:pr-4 ${current ? 'bg-race-500/[0.07]' : ''}`}>
      {current && <span className="absolute inset-y-0 left-0 w-[3px] bg-race-500" aria-hidden />}
      <button onClick={onOpen} className="group flex min-h-16 min-w-0 flex-1 items-center gap-3 text-left sm:gap-5">
        <span className="w-10 shrink-0 sm:w-12">
          <span className="block font-condensed text-[0.6rem] tracking-[0.2em] text-faint">{isFinish ? t('finish') : t('stageCp')}</span>
          <span className={`numeral block text-[1.9rem] sm:text-[2.2rem] ${done ? 'text-sky-400' : current ? 'text-race-500' : 'text-paper/35'}`}>
            {isFinish ? <Flag size={26} strokeWidth={2.4} className="mt-1" /> : String(stop.order).padStart(2, '0')}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[1.06rem] font-semibold leading-tight group-hover:underline group-hover:decoration-paper/30 group-hover:underline-offset-4">{stop.name}</span>
            {current && <span className="shrink-0 rounded-full bg-race-500 px-2 py-0.5 font-condensed text-[0.62rem] tracking-[0.16em] text-white">{t('stopCurrent')}</span>}
          </span>
          {stop.subtitle && <span className="mt-0.5 block truncate font-serif text-[1.02rem] leading-tight text-muted">{stop.subtitle}</span>}
          {checked && (
            <span className="mt-1 flex items-center gap-1 font-condensed text-[0.68rem] tracking-[0.14em] text-sky-300">
              <MapPin size={12} strokeWidth={2.5} /> {t('checkedIn')}
            </span>
          )}
        </span>
        <span className="hidden w-16 shrink-0 text-right sm:block">
          <span className="block font-condensed text-[0.6rem] tracking-[0.2em] text-faint">Split</span>
          <span className={`numeral block text-[1.2rem] ${split ? 'text-paper' : 'text-paper/20'}`}>{split ?? '—'}</span>
        </span>
      </button>
      <button
        data-testid={`checklist-gluehwein-${stop.id}`}
        aria-pressed={has}
        aria-label={`${t('gluehwein')} – ${stop.name}`}
        onClick={onToggle}
        className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full transition-[transform,background-color,box-shadow] duration-200 active:scale-90 ${
          has
            ? 'bg-sky-400 text-ink-950 shadow-[0_12px_26px_-12px_rgba(109,183,255,.9)]'
            : 'border-[1.5px] border-paper/20 text-paper hover:border-paper/45'
        }`}
      >
        {has ? <Check key="on" size={30} strokeWidth={3} className="animate-pop" /> : <Wine key="off" size={26} strokeWidth={1.9} />}
      </button>
    </li>
  )
}

export const splitOf = (iso: string | undefined) => (iso ? clock(iso) : null)
