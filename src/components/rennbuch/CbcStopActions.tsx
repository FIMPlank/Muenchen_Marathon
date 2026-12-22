import { Coffee, GlassWater, Mountain, Timer } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { computeJerseys, formatClimb } from '../../lib/jerseys'
import type { Stop } from '../../lib/backend/types'

/** Costa Blanca stop sheet: the one big action of this stop (Café / Gipfel-Selfie / Ziel-Getränk). */
export function CbcStopActions({ stop }: { stop: Stop }) {
  const t = useT()
  const me = useApp((s) => s.me)
  const checklist = useApp((s) => s.checklist)
  const rides = useApp((s) => s.rides)
  const profiles = useApp((s) => s.profiles)
  const toggleCafe = useApp((s) => s.toggleCafe)
  const toggleSummit = useApp((s) => s.toggleSummit)
  const toggleFinishDrink = useApp((s) => s.toggleFinishDrink)
  const kind = stop.kind ?? 'checkpoint'
  if (kind === 'checkpoint') return null
  const done = Object.values(checklist).some((c) => c.user_id === me?.id && c.stop_id === stop.id && (c.kind as string) === (kind === 'cafe' ? 'cafe' : kind === 'summit' ? 'summit' : 'finish_drink'))
  const best = kind === 'summit' && me ? computeJerseys({ profiles, checklist: {}, rides, photos: {} }).climbs[stop.id]?.find((c) => c.userId === me.id)?.seconds : undefined
  const Icon = kind === 'cafe' ? Coffee : kind === 'summit' ? Mountain : GlassWater
  const title = kind === 'cafe' ? t('cbcGameCafe') : kind === 'summit' ? t('cbcGameSummit') : t('cbcGameFinishDrink')
  const hint = kind === 'cafe' ? t('cbcGameCafeHint') : kind === 'summit' ? t('cbcGameSummitHint') : t('cbcGameFinishHint')
  const run = () => {
    navigator.vibrate?.(12)
    if (kind === 'cafe') void toggleCafe(stop.id)
    else if (kind === 'summit') void toggleSummit(stop.id)
    else void toggleFinishDrink(stop.id)
  }
  return (
    <button
      data-testid={`stop-cbc-${kind}`}
      aria-pressed={done}
      onClick={run}
      className={`pressable relative flex min-h-[108px] w-full items-center gap-4 overflow-hidden rounded-[1.4rem] px-5 text-left ${done ? 'bg-sky-400 text-ink-950' : 'surface-raised ring-accent'}`}
    >
      <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${done ? 'bg-ink-950/10' : 'bg-race-500 text-white'}`}>
        <Icon size={28} strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[1.3rem]">{title}</span>
        <span className={`mt-1 block font-serif text-[0.98rem] leading-snug ${done ? 'text-ink-700' : 'text-muted'}`}>{hint}</span>
        {best != null && (
          <span className="numeral mt-1.5 flex items-center gap-1.5 text-[1rem]">
            <Timer size={15} /> {t('cbcGameBestClimb', { time: formatClimb(best) })}
          </span>
        )}
      </span>
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${done ? 'animate-pop bg-ink-950 text-sky-300' : 'border-2 border-dashed border-paper/30'}`}>
        {done && <span className="text-[1.4rem] font-bold">✓</span>}
      </span>
    </button>
  )
}
