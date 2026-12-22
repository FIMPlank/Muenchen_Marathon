import { useMemo, useState } from 'react'
import { ChevronDown, Mountain } from 'lucide-react'
import { useApp } from '../../store/appStore'
import { useT } from '../../i18n'
import { elevationProfile, fromTuples, haversine } from '../../lib/gpx'
import { dayColor, useStageRoutes, type StageDay } from './StageRouteLayer'

const W = 320
const H = 84
const PAD = 6

/** Collapsible compact SVG elevation chart of the selected stage route, with summit markers. */
export function ElevationProfile({ day }: { day: StageDay }) {
  const t = useT()
  const stops = useApp((s) => s.stops)
  const routes = useStageRoutes()
  const [open, setOpen] = useState(true)
  const route = day === 'all' ? null : routes.find((r) => r.day === day)

  const data = useMemo(() => {
    if (!route || route.points.length < 2) return null
    const pts = fromTuples(route.points)
    const prof = elevationProfile(pts, 100)
    if (prof.length < 2) return null
    const total = prof[prof.length - 1].d
    const lo = Math.min(...prof.map((p) => p.ele))
    const hi = Math.max(...prof.map((p) => p.ele))
    const x = (d: number) => PAD + (d / total) * (W - 2 * PAD)
    const y = (e: number) => H - PAD - ((e - lo) / Math.max(1, hi - lo)) * (H - 2 * PAD - 8)
    const line = prof.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)} ${y(p.ele).toFixed(1)}`).join(' ')
    const area = `${line} L${x(total).toFixed(1)} ${H - PAD} L${x(0).toFixed(1)} ${H - PAD} Z`
    // summit markers: nearest route sample (≤ 400 m away) of this day's summit stops
    const marks = stops
      .filter((s) => s.kind === 'summit' && (s.day == null || s.day === route.day))
      .flatMap((s) => {
        let best = -1
        let bd = Infinity
        for (let i = 0; i < pts.length; i += 2) {
          const d = haversine(pts[i], { lat: s.lat, lon: s.lng })
          if (d < bd) {
            bd = d
            best = i
          }
        }
        if (best < 0 || bd > 400) return []
        let along = 0
        for (let i = 1; i <= best; i++) along += haversine(pts[i - 1], pts[i])
        const ele = pts[best].ele ?? lo
        return [{ id: s.id, name: s.name, cx: x(Math.min(along, total)), cy: y(ele) }]
      })
    return { line, area, marks, total, lo, hi }
  }, [route, stops])

  if (!route || !data) return null
  const c = dayColor(route.day)
  return (
    <div className="chrome pointer-events-auto overflow-hidden rounded-[1.25rem]" data-testid="elevation-profile">
      <button className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Mountain size={14} className="text-race-400" />
        <span className="eyebrow !text-[0.6rem]">{t('routeProfile')}</span>
        <span className="tnum ml-auto truncate text-[0.8rem] text-paper-dim">
          {(data.total / 1000).toFixed(1).replace('.', ',')} km · {Math.round(route.elevation_gain_m)} m ↑
        </span>
        <ChevronDown size={15} className={`shrink-0 text-faint transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="px-3 pb-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={route.name}>
            <path d={data.area} fill={c} opacity={0.22} />
            <path d={data.line} fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round" />
            {data.marks.map((m) => (
              <g key={m.id}>
                <line x1={m.cx} x2={m.cx} y1={m.cy} y2={H - PAD} stroke="#f3eee4" strokeOpacity={0.4} strokeDasharray="2 3" />
                <path d={`M${m.cx} ${m.cy - 8} l5 8 h-10 z`} fill="#f6c552" stroke="#05070b" strokeWidth={0.8} />
              </g>
            ))}
            <text x={PAD} y={10} fontSize={8} fill="#cfc8bb">{Math.round(data.hi)} m</text>
            <text x={PAD} y={H - 1} fontSize={8} fill="#cfc8bb">{Math.round(data.lo)} m</text>
          </svg>
          {data.marks.length > 0 && <div className="mt-1 truncate text-[0.72rem] text-muted">▲ {data.marks.map((m) => m.name).join(' · ')}</div>}
        </div>
      )}
    </div>
  )
}
