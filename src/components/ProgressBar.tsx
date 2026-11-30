/** Segmented race progress: one pip per unit (≤ 12), else a continuous bar. */
export function ProgressBar({
  value,
  max,
  label,
  colour = 'race',
  testId,
}: {
  value: number
  max: number
  label?: string
  colour?: 'race' | 'sky' | 'gold'
  testId?: string
}) {
  const done = value >= max && max > 0
  const fill = done ? 'bg-gold-400' : colour === 'sky' ? 'bg-sky-400' : colour === 'gold' ? 'bg-gold-400' : 'bg-race-500'
  const v = Math.min(value, max)
  return (
    <div data-testid={testId}>
      {label && <div className="tnum mb-2.5 font-condensed text-[0.82rem] tracking-[0.12em] text-paper-dim">{label}</div>}
      <div className="flex gap-1.5" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        {max <= 12 ? (
          Array.from({ length: max }, (_, i) => (
            <span key={i} className="relative h-2 flex-1 overflow-hidden rounded-full bg-paper/[0.08]">
              <span className={`absolute inset-0 origin-left rounded-full transition-transform duration-500 ease-[var(--ease-out-expo)] ${fill}`} style={{ transform: `scaleX(${i < v ? 1 : 0})`, transitionDelay: `${i * 50}ms` }} />
            </span>
          ))
        ) : (
          <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-paper/[0.08]">
            <span className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ${fill}`} style={{ width: `${max ? (v / max) * 100 : 0}%` }} />
          </span>
        )}
      </div>
    </div>
  )
}
