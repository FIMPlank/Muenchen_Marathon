import { SEED_BREWERIES, SEED_STOPS } from '../../data/stops'
import { useApp } from '../../store/appStore'

/** Race-ticker: checkpoint names scrolling endlessly (duplicated track, translate -50%). */
export function Marquee({ className = '' }: { className?: string }) {
  const muc = useApp((s) => s.edition) === 'muenchen'
  const items = [...(muc ? SEED_BREWERIES : SEED_STOPS)].sort((a, b) => a.order - b.order)
  const track = (
    <div className="flex shrink-0 items-center" aria-hidden>
      {items.map((s) => (
        <span key={s.id} className="flex items-center whitespace-nowrap">
          <span className="numeral px-3 text-[0.95rem] text-race-500">{String(s.order).padStart(2, '0')}</span>
          <span className="font-condensed text-[0.95rem] tracking-[0.16em] text-paper-dim">{s.name.replace('ZIEL: ', '')}</span>
          <span className="mx-5 h-1.5 w-1.5 rotate-45 bg-sky-500" />
        </span>
      ))}
    </div>
  )
  return (
    <div className={`fade-x overflow-hidden border-y border-paper/[0.08] py-3.5 ${className}`} aria-label={items.map((s) => s.name).join(', ')}>
      <div className="flex w-max animate-marquee">
        {track}
        {track}
      </div>
    </div>
  )
}
