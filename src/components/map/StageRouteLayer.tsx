import { useEffect, useMemo } from 'react'
import { Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useApp } from '../../store/appStore'
import { useT } from '../../i18n'
import type { StageRoute } from '../../lib/backend/types'

export type StageDay = number | 'all'

const VARS = ['--color-race-500', '--color-gold-400', '--color-sky-400', '--color-race-300', '--color-gold-600', '--color-sky-300', '--color-paper']
const FALLBACK = ['#ff3d2e', '#f6c552', '#4aa3ff', '#ff9a8c', '#b8831c', '#8cc4ff', '#f3eee4']
/** Leaflet writes SVG attributes, which cannot resolve var(): read the theme tokens once. */
export function dayColor(day: number): string {
  const i = (day - 1) % VARS.length
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(VARS[i]).trim()
    return v || FALLBACK[i]
  } catch {
    return FALLBACK[i]
  }
}

export function useStageRoutes(): StageRoute[] {
  const routes = useApp((s) => s.routes)
  return useMemo(() => Object.values(routes).sort((a, b) => a.day - b.day), [routes])
}

/** Inside <MapContainer>: poster-style stage route(s). Fits the map when the selected day changes. */
export function StageRouteLayer({ day, padding }: { day: StageDay; padding: { paddingTopLeft: L.PointTuple; paddingBottomRight: L.PointTuple } }) {
  const map = useMap()
  const routes = useStageRoutes()
  const shown = day === 'all' ? routes : routes.filter((r) => r.day === day)
  const key = shown.map((r) => r.id).join(',')

  useEffect(() => {
    const pts = shown.flatMap((r) => r.points.map((p) => [p[0], p[1]] as L.LatLngTuple))
    if (pts.length > 1) map.flyToBounds(L.latLngBounds(pts), { ...padding, duration: 0.7 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, day])

  const base = { lineCap: 'round' as const, lineJoin: 'round' as const }
  return (
    <>
      {shown.map((r) => {
        const pos = r.points.map((p) => [p[0], p[1]] as L.LatLngTuple)
        const c = dayColor(r.day)
        return (
          <span key={r.id}>
            <Polyline positions={pos} pathOptions={{ ...base, color: '#05070b', weight: 9, opacity: 0.5 }} interactive={false} />
            <Polyline positions={pos} pathOptions={{ ...base, color: c, weight: 5, opacity: 0.95 }} interactive={false} />
            <Polyline positions={pos} pathOptions={{ ...base, color: '#f3eee4', weight: 1.5, opacity: 0.7, dashArray: '1 10' }} interactive={false} />
          </span>
        )
      })}
    </>
  )
}

/** Day selector chips: only days that have a route, plus "Alle". */
export function StageDayChips({ day, onChange }: { day: StageDay; onChange: (d: StageDay) => void }) {
  const t = useT()
  const routes = useStageRoutes()
  if (!routes.length) return null
  const days = [...new Set(routes.map((r) => r.day))]
  const chip = (active: boolean) =>
    `pressable shrink-0 rounded-full border px-3.5 py-2 font-condensed text-[0.72rem] tracking-[0.12em] ${active ? 'border-race-500 bg-race-500 text-white' : 'border-paper/20 bg-ink-950/60 text-paper-dim backdrop-blur-md'}`
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-0.5" role="tablist" data-testid="stage-chips">
      {days.length > 1 && (
        <button role="tab" aria-selected={day === 'all'} className={chip(day === 'all')} onClick={() => onChange('all')} data-testid="stage-chip-all">
          {t('routeAll')}
        </button>
      )}
      {days.map((d) => (
        <button key={d} role="tab" aria-selected={day === d} className={chip(day === d)} onClick={() => onChange(d)} data-testid={`stage-chip-${d}`}>
          {t('routeStage', { n: d })}
        </button>
      ))}
    </div>
  )
}
