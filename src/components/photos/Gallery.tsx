import { useMemo } from 'react'
import type { Photo, Stop } from '../../lib/backend/types'
import { useT } from '../../i18n'
import { PhotoTile } from './PhotoTile'

interface Group {
  key: string
  stop: Stop | null
  photos: Photo[]
}

/**
 * Editorial gallery: photos grouped by checkpoint (route order, "unterwegs" last), each group
 * a condensed header + asymmetric composition. Desktop: 12-col (7/5 lead, then thirds).
 * Phone: 2-col with a full-width feature per group.
 * `order` = flattened photo order (for the viewer index).
 */
export function useGalleryGroups(photos: Photo[], stops: Stop[]) {
  return useMemo(() => {
    const byStop = new Map<string, Group>()
    const sorted = [...photos].sort((a, b) => b.created_at.localeCompare(a.created_at))
    for (const p of sorted) {
      const stop = stops.find((s) => s.id === p.stop_id) ?? null
      const key = stop ? `s${stop.id}` : 'none'
      if (!byStop.has(key)) byStop.set(key, { key, stop, photos: [] })
      byStop.get(key)!.photos.push(p)
    }
    // editorial: a captioned shot leads its group (newest captioned wins), rest stay newest-first
    for (const g of byStop.values()) {
      const lead = g.photos.findIndex((p) => p.caption)
      if (lead > 0) g.photos.unshift(...g.photos.splice(lead, 1))
    }
    const groups = [...byStop.values()].sort((a, b) => (a.stop?.order ?? 99) - (b.stop?.order ?? 99))
    const order = groups.flatMap((g) => g.photos)
    return { groups, order }
  }, [photos, stops])
}

/** span classes per position inside a group (phone / desktop) */
function span(i: number, n: number): string {
  // phone: full-width feature, then pairs; an odd leftover goes full width
  const phone = i === 0 ? 'col-span-2 row-span-2' : (n - 1) % 2 === 1 && i === n - 1 ? 'col-span-2' : ''
  // desktop: 7/5 lead block (feature + two stacked), then rows of thirds;
  // a leftover of 1 becomes a full-width panorama strip, a leftover of 2 two halves
  let desk: string
  if (n === 1) desk = 'md:col-span-8 md:row-span-2'
  else if (n === 2) desk = i === 0 ? 'md:col-span-7 md:row-span-2' : 'md:col-span-5 md:row-span-2'
  else if (i === 0) desk = 'md:col-span-7 md:row-span-2'
  else if (i <= 2) desk = 'md:col-span-5 md:row-span-1'
  else {
    const rest = n - 3
    const k = i - 3
    const full = Math.floor(rest / 3) * 3
    if (k < full) desk = 'md:col-span-4 md:row-span-1'
    else desk = rest % 3 === 1 ? 'md:col-span-12 md:row-span-1' : 'md:col-span-6 md:row-span-1'
  }
  return `${phone} ${desk}`
}

export function Gallery({ groups, order, bibs, onOpen }: { groups: Group[]; order: Photo[]; bibs: Record<string, number>; onOpen: (i: number) => void }) {
  const t = useT()
  return (
    <div className="space-y-10 md:space-y-14" data-testid="photo-grid">
      {groups.map((g, gi) => (
        <section key={g.key} className="stagger" style={{ ['--i' as string]: gi }}>
          <header className="mb-3.5 flex items-center gap-3 md:mb-5">
            <span className="numeral shrink-0 whitespace-nowrap text-[1.5rem] text-race-500 md:text-[2rem]">{g.stop ? `CP ${String(g.stop.order).padStart(2, '0')}` : '—'}</span>
            <span className="min-w-0 truncate font-condensed text-[0.85rem] tracking-[0.16em] text-paper md:text-[1rem]">{g.stop?.name ?? t('photoOnTheWay')}</span>
            <span className="rule min-w-6 flex-1" aria-hidden />
            <span className="eyebrow shrink-0 tnum">
              {g.photos.length} {t('photoCount')}
            </span>
          </header>
          <div className="grid grid-flow-dense auto-rows-[42vw] grid-cols-2 gap-2 sm:auto-rows-[200px] md:auto-rows-[150px] md:grid-cols-12 md:gap-3 lg:auto-rows-[180px] xl:auto-rows-[210px]">
            {g.photos.map((p, i) => (
              <div key={p.id} className={span(i, g.photos.length)}>
                <PhotoTile photo={p} bib={bibs[p.user_id]} feature={i === 0} onClick={() => onOpen(order.indexOf(p))} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
