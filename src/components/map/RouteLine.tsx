import { useMemo } from 'react'
import { Polyline } from 'react-leaflet'
import type { LatLng } from '../../lib/route'
import type { Stop } from '../../lib/backend/types'

function nearestIndex(points: LatLng[], p: { lat: number; lng: number }, from = 0): number {
  let best = from
  let bestD = Infinity
  for (let i = from; i < points.length; i++) {
    const d = (points[i][0] - p.lat) ** 2 + (points[i][1] - p.lng) ** 2
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best
}

/**
 * Broadcast course line.
 * - done legs: Weißblau
 * - next leg (previous checkpoint → current): race-red with a flowing dash + soft glow
 * - remaining: thin paper dots
 */
export function RouteLine({ points, stops, currentStopId }: { points: LatLng[]; stops: Stop[]; currentStopId: number | null }) {
  const parts = useMemo(() => {
    if (points.length < 2) return null
    const sorted = [...stops].sort((a, b) => a.order - b.order)
    const empty: LatLng[] = []
    if (currentStopId == null) return { done: points, next: empty, rest: empty } // course complete
    const curIdx = sorted.findIndex((s) => s.id === currentStopId)
    if (curIdx <= 0) return { done: empty, next: empty, rest: points } // nothing done yet
    let from = 0
    const idx: number[] = []
    for (const s of sorted) {
      from = nearestIndex(points, s, from)
      idx.push(from)
    }
    const a = idx[curIdx - 1]
    const b = idx[curIdx]
    return { done: points.slice(0, a + 1), next: points.slice(a, b + 1), rest: points.slice(b) }
  }, [points, stops, currentStopId])

  if (!parts) return null
  const base = { lineCap: 'round' as const, lineJoin: 'round' as const }
  return (
    <>
      {parts.rest.length > 1 && (
        <>
          <Polyline positions={parts.rest} pathOptions={{ ...base, color: '#05070b', weight: 6, opacity: 0.35 }} interactive={false} />
          <Polyline positions={parts.rest} pathOptions={{ ...base, color: '#f3eee4', weight: 3, opacity: 0.8, dashArray: '0.5 8' }} interactive={false} />
        </>
      )}
      {parts.done.length > 1 && (
        <>
          <Polyline positions={parts.done} pathOptions={{ ...base, color: '#05070b', weight: 8, opacity: 0.4 }} interactive={false} />
          <Polyline positions={parts.done} pathOptions={{ ...base, color: '#6db7ff', weight: 4, opacity: 0.95 }} interactive={false} />
        </>
      )}
      {parts.next.length > 1 && (
        <>
          <Polyline positions={parts.next} pathOptions={{ ...base, color: '#ff3d2e', weight: 16, opacity: 0.18 }} interactive={false} />
          <Polyline positions={parts.next} pathOptions={{ ...base, color: '#ff3d2e', weight: 5, opacity: 1 }} interactive={false} />
          <Polyline positions={parts.next} pathOptions={{ ...base, color: '#ffd6cf', weight: 2, opacity: 0.95, className: 'cmm-route-flow' }} interactive={false} />
        </>
      )}
    </>
  )
}
