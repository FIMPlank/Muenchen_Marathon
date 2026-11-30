import { Beer } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp, entriesFor } from '../../store/appStore'

/** München edition: state of the once-per-tour Weißbier joker for one brewery. */
export function useJoker(stopId: number) {
  const me = useApp((s) => s.me)
  const checklist = useApp((s) => s.checklist)
  const stops = useApp((s) => s.stops)
  const mine = me ? entriesFor(checklist, me.id) : []
  const hasMass = mine.some((c) => c.kind === 'mass' && c.stop_id === stopId)
  const wb = mine.filter((c) => c.kind === 'weissbier')
  const here = wb.filter((c) => c.stop_id === stopId).length
  const otherId = wb.find((c) => c.stop_id !== stopId && c.stop_id != null)?.stop_id ?? null
  const otherName = otherId != null ? (stops.find((s) => s.id === otherId)?.name ?? '') : ''
  return { hasMass, here, usedElsewhere: otherId != null, otherName, blocked: hasMass && here === 0 }
}

/** Two small glass toggles = the Weißbier-Joker (2 Weißbier replace this brewery's Maß). */
export function WeissbierJoker({ stopId, compact = false }: { stopId: number; compact?: boolean }) {
  const t = useT()
  const addWeissbier = useApp((s) => s.addWeissbier)
  const removeWeissbier = useApp((s) => s.removeWeissbier)
  const j = useJoker(stopId)
  const disabled = j.usedElsewhere || j.blocked
  const reason = j.usedElsewhere ? t('muenchenRuleJokerUsed', { stop: j.otherName }) : j.blocked ? t('muenchenRuleJokerBlocked') : t('muenchenRuleWeissbierHint')
  const tap = (k: number) => {
    navigator.vibrate?.(10)
    if (k <= j.here) removeWeissbier(stopId)
    else addWeissbier(stopId)
  }
  return (
    <div data-testid={`checklist-weissbier-${stopId}`} data-count={j.here} aria-disabled={disabled} className={`flex items-center gap-3 ${disabled ? 'opacity-60' : ''}`}>
      <div className="flex gap-2">
        {[1, 2].map((k) => (
          <button
            key={k}
            data-testid={`checklist-weissbier-${stopId}-${k}`}
            aria-pressed={j.here >= k}
            aria-label={`${t('muenchenRuleWeissbierGlass', { n: k })}`}
            disabled={disabled && j.here < k}
            onClick={() => tap(k)}
            className={`pressable flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              j.here >= k ? 'bg-gold-400 text-ink-950' : 'border-[1.5px] border-paper/20 text-paper-dim'
            } ${disabled && j.here < k ? 'cursor-not-allowed' : ''}`}
          >
            <Beer size={19} strokeWidth={2} />
          </button>
        ))}
      </div>
      <div className="min-w-0">
        <div className="font-condensed text-[0.7rem] tracking-[0.14em] text-paper-dim">{t('muenchenRuleWeissbier')}</div>
        {!compact && <div className="font-serif text-[0.95rem] leading-tight text-muted">{reason}</div>}
        {compact && disabled && <div className="font-serif text-[0.9rem] leading-tight text-muted">{reason}</div>}
      </div>
    </div>
  )
}
