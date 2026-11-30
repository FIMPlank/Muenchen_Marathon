/** Shared drawing kit for the boss sprites (64×64 procedural pixel art). */
import { Grid, type Frame, type Palette } from '../../sprites/pixel'

export const N = 64
export type Trio = [string, string, string] // light, mid, shadow
export interface Layer {
  frame: Frame
  cls?: string
  x?: number
  y?: number
}
export interface BossArt {
  palette: Palette
  /** palette keys that get a red flush when the boss is angry */
  flush: string[]
  back: Layer[]
  front: Layer[]
  faceCls?: string
  eyes: { open: Frame; blink: Frame; angry: Frame }
  mouth: { a: Frame; b: Frame; angry: Frame }
  /** anchors (x,y) where steam leaves the head when angry */
  steam: [number, number][]
  rubble: Frame
}

export const G = () => new Grid(N, N)

export function hash(x: number, y: number, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0
  h = (h ^ (h >>> 13)) * 1274126177
  return ((h ^ (h >>> 16)) >>> 0) % 1000
}

/** Ellipse lit from the top-left in three steps. */
export function blob(g: Grid, cx: number, cy: number, rx: number, ry: number, c: Trio, bias = 0) {
  g.ellipse(cx, cy, rx, ry, (px, py) => {
    const nx = (px - cx) / rx
    const ny = (py - cy) / ry
    const l = -(0.45 * nx + 0.85 * ny) + bias
    return l > 0.5 ? c[0] : l < -0.28 ? c[2] : c[1]
  })
}

/** Rectangle with a lit top/left edge and a shaded bottom/right edge. */
export function slab(g: Grid, x: number, y: number, w: number, h: number, c: Trio) {
  g.rect(x, y, w, h, c[1])
  if (w > 2) {
    g.rect(x, y, w, 1, c[0])
    g.rect(x, y + h - 1, w, 1, c[2])
  }
  if (h > 2) {
    g.rect(x, y, 1, h - 1, c[0])
    g.rect(x + w - 1, y + 1, 1, h - 1, c[2])
  }
}

/** Thick shaded stroke (limbs, handles). */
export function thick(g: Grid, x0: number, y0: number, x1: number, y1: number, r: number, c: Trio) {
  const dx = x1 - x0
  const dy = y1 - y0
  const L2 = dx * dx + dy * dy || 1
  g.fill(
    (px, py) => {
      const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L2))
      return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t)) <= r
    },
    (px, py) => {
      const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L2))
      const off = py - (y0 + dy * t)
      return off < -r * 0.38 ? c[0] : off > r * 0.4 ? c[2] : c[1]
    },
  )
}

/** Draw into a temp grid, add an outline, stamp: gives each part its own rim. */
export function part(g: Grid, fn: (t: Grid) => void, rim = 'o') {
  const t = new Grid(g.w, g.h)
  fn(t)
  t.outline(rim)
  g.stamp(t.rows())
}

/** Sprinkle a char over pixels of the grid that currently equal `on`. */
export function sprinkle(g: Grid, on: string, ch: string, per1000: number, seed = 1) {
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) if (g.get(x, y) === on && hash(x, y, seed) < per1000) g.set(x, y, ch)
}

/** Tufty/jagged disc (manes, beards, fur). */
export function tufts(
  g: Grid,
  cx: number,
  cy: number,
  base: number,
  amp: number,
  n: number,
  phase: number,
  c: Trio,
  squash = 1,
) {
  const tri = (v: number) => Math.abs(v - Math.floor(v) - 0.5) * 2
  const R = (dx: number, dy: number) => {
    const th = Math.atan2(dy, Math.abs(dx))
    return base + amp * tri((th * n) / Math.PI + phase)
  }
  g.fill(
    (px, py) => Math.hypot(px - cx, (py - cy) / squash) <= R(px - cx, (py - cy) / squash),
    (px, py) => {
      const dx = px - cx
      const dy = (py - cy) / squash
      const r = R(dx, dy)
      const f = Math.hypot(dx, dy) / r
      const th = Math.atan2(dy, Math.abs(dx))
      const t = tri((th * n) / Math.PI + phase)
      if (t < 0.3 && f > 0.6) return c[2]
      if (dy < -r * 0.25 && t > 0.55 && f > 0.55) return c[0]
      if (dy > r * 0.4) return c[2]
      return c[1]
    },
  )
}

export function pair(g: Grid, cx2: number, frame: Frame, x: number, y: number) {
  g.stamp(frame, x, y)
  const w = Math.max(...frame.map((r) => r.length))
  g.stamp(
    frame.map((r) => [...r.padEnd(w, '.')].reverse().join('')),
    cx2 - x - w,
    y,
  )
}

export function frameOf(fn: (g: Grid) => void): Frame {
  const g = G()
  fn(g)
  return g.rows()
}

/** Pile of rubble at the bottom, coloured with the boss's own keys. */
export function rubblePile(c: Trio, extra?: (g: Grid) => void, seed = 3): Frame {
  const g = G()
  for (let x = 12; x < 52; x++) {
    const k = 1 - Math.abs(x - 31.5) / 20
    const h = Math.round(17 * Math.pow(Math.max(k, 0), 0.7)) + (hash(x, 0, seed) % 3) - 1
    for (let y = 62 - h; y < 62; y++) {
      const top = y === 62 - h
      const hh = hash(x, y, seed)
      g.set(x, y, top || hh < 140 ? c[0] : hh > 780 ? c[2] : c[1])
    }
  }
  // loose lumps
  for (const [x, y, r] of [[9, 59.5, 2.6], [54, 58.5, 3.2], [16, 55, 2.2], [47, 53, 2.4]] as number[][]) blob(g, x, y, r + 0.6, r, c)
  // cracks
  for (let i = 0; i < 9; i++) {
    const x = 14 + ((hash(i, 1, seed) * 37) % 36)
    const y = 52 + (hash(i, 2, seed) % 9)
    if (g.get(x, y) !== '.') g.set(x, y, 'o')
  }
  g.outline('o')
  extra?.(g)
  return g.rows()
}
