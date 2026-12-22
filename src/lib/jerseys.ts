import type { ChecklistEntry, Photo, Profile, RideUpload, Stop } from './backend/types'

/**
 * Costa Blanca Classic – jersey maths (pure, no React).
 *  maillot rojo   = overall points
 *  maillot lunares (Bergtrikot) = summits ×2 + best-time bonus (fastest +3 / 2nd +2 / 3rd +1 per summit)
 *  maillot verde  = café stops + sprints (first member to check in at a stop)
 *  maillot blanco = most photos
 *  farolillo rojo = last overall
 */
export type JerseyId = 'rojo' | 'lunares' | 'verde' | 'blanco' | 'farolillo'
export const JERSEY_IDS: JerseyId[] = ['rojo', 'lunares', 'verde', 'blanco', 'farolillo']

export const POINTS = { cafe: 1, summit: 2, finish: 1, checkin: 1, kmPerPoint: 10, kmCap: 40 }
export const CLIMB_BONUS = [3, 2, 1]

export interface JerseyRow {
  userId: string
  name: string
  points: number
  cafes: number
  summits: number
  finishes: number
  checkins: number
  km: number
  hm: number
  rides: number
  photos: number
  sprints: number
  /** Bergwertung */
  climbPoints: number
  /** Grünes Trikot */
  greenPoints: number
  rank: number
}

export interface ClimbTime {
  userId: string
  seconds: number
}

export interface JerseyResult {
  rows: JerseyRow[]
  holders: Record<JerseyId, string | null>
  /** per summit stop id: members sorted by best (lowest) time */
  climbs: Record<number, ClimbTime[]>
}

interface Input {
  profiles: Record<string, Pick<Profile, 'id' | 'display_name'>>
  checklist: Record<string, ChecklistEntry>
  rides: Record<string, RideUpload>
  photos: Record<string, Pick<Photo, 'user_id'>>
  stops?: Pick<Stop, 'id' | 'kind'>[]
}

export function bestClimbs(rides: Record<string, RideUpload>, members: Set<string>): Record<number, ClimbTime[]> {
  const best: Record<number, Record<string, number>> = {}
  for (const r of Object.values(rides)) {
    if (!members.has(r.user_id)) continue
    for (const c of r.climbs ?? []) {
      if (!(c.seconds > 0)) continue
      const m = (best[c.stop_id] ??= {})
      if (m[r.user_id] == null || c.seconds < m[r.user_id]) m[r.user_id] = c.seconds
    }
  }
  const out: Record<number, ClimbTime[]> = {}
  for (const [sid, m] of Object.entries(best))
    out[Number(sid)] = Object.entries(m)
      .map(([userId, seconds]) => ({ userId, seconds }))
      .sort((a, b) => a.seconds - b.seconds || a.userId.localeCompare(b.userId))
  return out
}

export function computeJerseys(inp: Input): JerseyResult {
  const ids = Object.keys(inp.profiles)
  const members = new Set(ids)
  const climbs = bestClimbs(inp.rides, members)

  const cafes: Record<string, Set<number>> = {}
  const summits: Record<string, Set<number>> = {}
  const finishes: Record<string, Set<number>> = {}
  const checkins: Record<string, Set<number>> = {}
  const firstCheckin: Record<number, { userId: string; at: string }> = {}
  const add = (m: Record<string, Set<number>>, u: string, s: number) => (m[u] ??= new Set()).add(s)

  for (const c of Object.values(inp.checklist)) {
    if (!members.has(c.user_id) || c.stop_id == null) continue
    if ((c.kind as string) === 'cafe') add(cafes, c.user_id, c.stop_id)
    else if ((c.kind as string) === 'summit') add(summits, c.user_id, c.stop_id)
    else if ((c.kind as string) === 'finish_drink') add(finishes, c.user_id, c.stop_id)
    else if (c.kind === 'checkin') {
      add(checkins, c.user_id, c.stop_id)
      const f = firstCheckin[c.stop_id]
      if (!f || c.created_at < f.at) firstCheckin[c.stop_id] = { userId: c.user_id, at: c.created_at }
    }
  }
  // a timed climb counts as having reached the summit
  for (const [sid, list] of Object.entries(climbs)) for (const c of list) add(summits, c.userId, Number(sid))

  const sprints: Record<string, number> = {}
  for (const f of Object.values(firstCheckin)) sprints[f.userId] = (sprints[f.userId] ?? 0) + 1

  const bonus: Record<string, number> = {}
  for (const list of Object.values(climbs)) list.slice(0, CLIMB_BONUS.length).forEach((c, i) => (bonus[c.userId] = (bonus[c.userId] ?? 0) + CLIMB_BONUS[i]))

  const photoN: Record<string, number> = {}
  for (const p of Object.values(inp.photos)) if (members.has(p.user_id)) photoN[p.user_id] = (photoN[p.user_id] ?? 0) + 1

  const km: Record<string, number> = {}
  const hm: Record<string, number> = {}
  const rideN: Record<string, number> = {}
  for (const r of Object.values(inp.rides)) {
    if (!members.has(r.user_id)) continue
    km[r.user_id] = (km[r.user_id] ?? 0) + r.distance_m / 1000
    hm[r.user_id] = (hm[r.user_id] ?? 0) + r.elevation_gain_m
    rideN[r.user_id] = (rideN[r.user_id] ?? 0) + 1
  }

  const rows: JerseyRow[] = ids.map((id) => {
    const nCafe = cafes[id]?.size ?? 0
    const nSummit = summits[id]?.size ?? 0
    const nFin = finishes[id]?.size ?? 0
    const nCheck = checkins[id]?.size ?? 0
    const k = km[id] ?? 0
    const kmPts = Math.min(POINTS.kmCap, Math.round(k / POINTS.kmPerPoint))
    return {
      userId: id,
      name: inp.profiles[id].display_name,
      cafes: nCafe,
      summits: nSummit,
      finishes: nFin,
      checkins: nCheck,
      km: k,
      hm: hm[id] ?? 0,
      rides: rideN[id] ?? 0,
      photos: photoN[id] ?? 0,
      sprints: sprints[id] ?? 0,
      points: nCafe * POINTS.cafe + nSummit * POINTS.summit + nFin * POINTS.finish + nCheck * POINTS.checkin + kmPts,
      climbPoints: nSummit * 2 + (bonus[id] ?? 0),
      greenPoints: nCafe + (sprints[id] ?? 0),
      rank: 0,
    }
  })

  const byName = (a: JerseyRow, b: JerseyRow) => a.name.localeCompare(b.name) || a.userId.localeCompare(b.userId)
  rows.sort((a, b) => b.points - a.points || byName(a, b))
  let lastPts = -1
  let lastRank = 0
  rows.forEach((r, i) => {
    r.rank = r.points === lastPts ? lastRank : i + 1
    lastPts = r.points
    lastRank = r.rank
  })

  const top = (key: 'points' | 'climbPoints' | 'greenPoints' | 'photos'): string | null => {
    const sorted = [...rows].sort((a, b) => b[key] - a[key] || byName(a, b))
    return sorted[0] && sorted[0][key] > 0 ? sorted[0].userId : null
  }
  const last = rows.length >= 2 ? rows[rows.length - 1] : null
  const holders: Record<JerseyId, string | null> = {
    rojo: top('points'),
    lunares: top('climbPoints'),
    verde: top('greenPoints'),
    blanco: top('photos'),
    farolillo: last && last.points < rows[0].points ? last.userId : null,
  }
  return { rows, holders, climbs }
}

export function formatClimb(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`
}
