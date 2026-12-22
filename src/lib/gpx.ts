/**
 * GPX / TCX parsing + ride maths (Costa Blanca Classic). Pure: DOMParser is used when present,
 * otherwise a small regex tokenizer (node tests).
 */
export interface GpxPoint {
  lat: number
  lon: number
  ele: number | null
  /** epoch ms */
  t: number | null
}
export interface ParsedTrack {
  points: GpxPoint[]
  name: string | null
}
export interface RideStats {
  distance_m: number
  elevation_gain_m: number
  moving_time_s: number
  started_at: string | null
  elapsed_s: number
}

const R = 6371008.8
const rad = (d: number) => (d * Math.PI) / 180

export function haversine(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

// ---------- parsing ----------

const num = (s: string | null | undefined): number | null => {
  if (s == null) return null
  const n = parseFloat(s.trim())
  return Number.isFinite(n) ? n : null
}
const time = (s: string | null | undefined): number | null => {
  if (!s) return null
  const n = Date.parse(s.trim())
  return Number.isFinite(n) ? n : null
}
const validLL = (lat: number | null, lon: number | null): lat is number =>
  lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0)

function parseWithDom(xml: string): ParsedTrack | null {
  if (typeof DOMParser === 'undefined') return null
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) return null
  const byLocal = (root: ParentNode, name: string) => Array.from((root as Element).getElementsByTagNameNS?.('*', name) ?? [])
  const text = (el: Element, name: string) => byLocal(el, name)[0]?.textContent ?? null
  let els = byLocal(doc, 'trkpt')
  if (!els.length) els = byLocal(doc, 'rtept')
  const points: GpxPoint[] = []
  if (els.length) {
    for (const e of els) {
      const lat = num(e.getAttribute('lat'))
      const lon = num(e.getAttribute('lon'))
      if (validLL(lat, lon)) points.push({ lat, lon: lon as number, ele: num(text(e, 'ele')), t: time(text(e, 'time')) })
    }
  } else {
    for (const e of byLocal(doc, 'Trackpoint')) {
      const lat = num(text(e, 'LatitudeDegrees'))
      const lon = num(text(e, 'LongitudeDegrees'))
      if (validLL(lat, lon)) points.push({ lat, lon: lon as number, ele: num(text(e, 'AltitudeMeters')), t: time(text(e, 'Time')) })
    }
  }
  const name = byLocal(doc, 'name')[0]?.textContent?.trim() || null
  return { points, name }
}

function parseWithRegex(xml: string): ParsedTrack {
  const inner = (s: string, tag: string) => new RegExp(`<(?:\\w+:)?${tag}\\b[^>]*>([^<]*)</(?:\\w+:)?${tag}>`).exec(s)?.[1] ?? null
  const attr = (s: string, a: string) => new RegExp(`\\b${a}\\s*=\\s*["']([^"']+)["']`).exec(s)?.[1] ?? null
  const points: GpxPoint[] = []
  const grab = (tag: string) => {
    const re = new RegExp(`<${tag}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${tag}>)`, 'g')
    let m: RegExpExecArray | null
    while ((m = re.exec(xml))) {
      const lat = num(attr(m[1], 'lat'))
      const lon = num(attr(m[1], 'lon'))
      if (validLL(lat, lon)) points.push({ lat, lon: lon as number, ele: num(inner(m[2] ?? '', 'ele')), t: time(inner(m[2] ?? '', 'time')) })
    }
  }
  grab('trkpt')
  if (!points.length) grab('rtept')
  if (!points.length) {
    const re = /<Trackpoint\b[^>]*>([\s\S]*?)<\/Trackpoint>/g
    let m: RegExpExecArray | null
    while ((m = re.exec(xml))) {
      const lat = num(inner(m[1], 'LatitudeDegrees'))
      const lon = num(inner(m[1], 'LongitudeDegrees'))
      if (validLL(lat, lon)) points.push({ lat, lon: lon as number, ele: num(inner(m[1], 'AltitudeMeters')), t: time(inner(m[1], 'Time')) })
    }
  }
  return { points, name: inner(xml, 'name')?.trim() || null }
}

/** GPX (trk/rte) or TCX text → points. Throws when nothing usable is found. */
export function parseGpx(xmlText: string): ParsedTrack {
  let out: ParsedTrack | null = null
  try {
    out = parseWithDom(xmlText)
  } catch {
    out = null
  }
  if (!out || !out.points.length) out = parseWithRegex(xmlText)
  if (out.points.length < 2) throw new Error('GPX: no track points')
  return out
}

// ---------- maths ----------

export function distanceM(points: GpxPoint[]): number {
  let d = 0
  for (let i = 1; i < points.length; i++) d += haversine(points[i - 1], points[i])
  return d
}

/** Moving-average smoothing of elevations (missing values are interpolated from neighbours). */
export function smoothElevations(points: GpxPoint[], window = 5): number[] {
  const raw: (number | null)[] = points.map((p) => p.ele)
  let last: number | null = raw.find((e) => e != null) ?? null
  const filled = raw.map((e) => (last = e ?? last) ?? 0)
  const half = Math.floor(window / 2)
  return filled.map((_, i) => {
    let s = 0
    let n = 0
    for (let j = Math.max(0, i - half); j <= Math.min(filled.length - 1, i + half); j++) {
      s += filled[j]
      n++
    }
    return s / n
  })
}

/** Total ascent: smoothed + hysteresis (a rise counts once it exceeds `threshold` m). */
export function elevationGain(points: GpxPoint[], threshold = 3): number {
  if (!points.some((p) => p.ele != null)) return 0
  const e = smoothElevations(points)
  let gain = 0
  let ref = e[0]
  for (let i = 1; i < e.length; i++) {
    if (e[i] - ref >= threshold) {
      gain += e[i] - ref
      ref = e[i]
    } else if (e[i] < ref) ref = e[i]
  }
  return gain
}

/** Seconds spent moving: skips gaps (>5 min between fixes) and speeds below 2 km/h. */
export function movingTimeS(points: GpxPoint[], minKmh = 2, maxGapS = 300): number {
  let total = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a.t == null || b.t == null) continue
    const dt = (b.t - a.t) / 1000
    if (dt <= 0 || dt > maxGapS) continue
    const kmh = (haversine(a, b) / dt) * 3.6
    if (kmh >= minKmh) total += dt
  }
  return total
}

export function rideStats(points: GpxPoint[]): RideStats {
  const ts = points.map((p) => p.t).filter((t): t is number => t != null)
  return {
    distance_m: Math.round(distanceM(points)),
    elevation_gain_m: Math.round(elevationGain(points)),
    moving_time_s: Math.round(movingTimeS(points)),
    started_at: ts.length ? new Date(ts[0]).toISOString() : null,
    elapsed_s: ts.length > 1 ? Math.round((ts[ts.length - 1] - ts[0]) / 1000) : 0,
  }
}

/** Douglas–Peucker (iterative) with a metric tolerance; widens tolerance until ≤ maxPoints. */
export function simplify(points: GpxPoint[], maxPoints = 1500): GpxPoint[] {
  if (points.length <= maxPoints) return points
  const lat0 = rad(points[0].lat)
  const xy = points.map((p) => [rad(p.lon) * Math.cos(lat0) * R, rad(p.lat) * R])
  const run = (eps: number) => {
    const keep = new Uint8Array(points.length)
    keep[0] = keep[points.length - 1] = 1
    const stack: [number, number][] = [[0, points.length - 1]]
    while (stack.length) {
      const [s, e] = stack.pop()!
      let max = 0
      let idx = -1
      const [x1, y1] = xy[s]
      const [x2, y2] = xy[e]
      const dx = x2 - x1
      const dy = y2 - y1
      const len2 = dx * dx + dy * dy
      for (let i = s + 1; i < e; i++) {
        let t = len2 ? ((xy[i][0] - x1) * dx + (xy[i][1] - y1) * dy) / len2 : 0
        t = Math.max(0, Math.min(1, t))
        const d = Math.hypot(xy[i][0] - (x1 + t * dx), xy[i][1] - (y1 + t * dy))
        if (d > max) {
          max = d
          idx = i
        }
      }
      if (idx > 0 && max > eps) {
        keep[idx] = 1
        stack.push([s, idx], [idx, e])
      }
    }
    return points.filter((_, i) => keep[i])
  }
  let eps = 1
  let out = run(eps)
  while (out.length > maxPoints && eps < 5000) {
    eps *= 1.6
    out = run(eps)
  }
  return out
}

/** Time (s) from the last pass at the foot before first arrival at the summit; null if either is missing. */
export function timeClimb(
  points: GpxPoint[],
  foot: { lat: number; lng: number },
  summit: { lat: number; lng: number },
  radiusM = 60,
): number | null {
  const near = (p: GpxPoint, c: { lat: number; lng: number }) => haversine(p, { lat: c.lat, lon: c.lng }) <= radiusM
  const top = points.findIndex((p) => near(p, summit))
  if (top < 0) return null
  let start = -1
  for (let i = top; i >= 0; i--) {
    if (near(points[i], foot)) {
      start = i
      break
    }
  }
  if (start < 0) return null
  const a = points[start].t
  const b = points[top].t
  if (a == null || b == null || b < a) return null
  return Math.round((b - a) / 1000)
}

/** Evenly spaced (by distance) elevation samples for charts. */
export function elevationProfile(points: GpxPoint[], samples = 120): { d: number; ele: number }[] {
  if (points.length < 2) return []
  const ele = smoothElevations(points)
  const cum = [0]
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + haversine(points[i - 1], points[i]))
  const total = cum[cum.length - 1]
  if (total <= 0) return []
  const out: { d: number; ele: number }[] = []
  let j = 1
  for (let s = 0; s < samples; s++) {
    const d = (total * s) / (samples - 1)
    while (j < cum.length - 1 && cum[j] < d) j++
    const span = cum[j] - cum[j - 1] || 1
    const f = Math.max(0, Math.min(1, (d - cum[j - 1]) / span))
    out.push({ d, ele: ele[j - 1] + (ele[j] - ele[j - 1]) * f })
  }
  return out
}

/** Stored route points ([lat,lng,ele]) ⇄ GpxPoint */
export const fromTuples = (pts: [number, number, number][]): GpxPoint[] => pts.map(([lat, lon, ele]) => ({ lat, lon, ele, t: null }))
export const toTuples = (pts: GpxPoint[]): [number, number, number][] =>
  pts.map((p) => [+p.lat.toFixed(6), +p.lon.toFixed(6), Math.round((p.ele ?? 0) * 10) / 10])
