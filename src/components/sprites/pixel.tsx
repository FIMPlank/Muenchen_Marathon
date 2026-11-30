/**
 * Tiny pixel-art engine: frames are arrays of strings (one char per pixel,
 * '.' = transparent) + a palette map. Rendered as crisp SVG with one <rect>
 * per run of same-coloured pixels (horizontal runs, merged vertically when
 * identical on consecutive rows) to keep the DOM small.
 */
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'

export type Palette = Record<string, string>
export type Frame = readonly string[]

export interface PxRect {
  x: number
  y: number
  w: number
  h: number
  c: string
}

const runCache = new WeakMap<Frame, Map<Palette, PxRect[]>>()

/** Convert a frame to merged rects. */
export function frameRuns(frame: Frame, palette: Palette): PxRect[] {
  let byPal = runCache.get(frame)
  if (!byPal) runCache.set(frame, (byPal = new Map()))
  const hit = byPal.get(palette)
  if (hit) return hit

  const out: PxRect[] = []
  const open = new Map<string, PxRect>() // key "x:w:c" -> rect still growing downward
  frame.forEach((row, y) => {
    const next = new Map<string, PxRect>()
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      if (ch === '.' || ch === ' ' || !palette[ch]) {
        x++
        continue
      }
      let w = 1
      while (x + w < row.length && row[x + w] === ch) w++
      const key = `${x}:${w}:${ch}`
      const prev = open.get(key)
      if (prev) {
        prev.h++
        next.set(key, prev)
      } else {
        const r: PxRect = { x, y, w, h: 1, c: palette[ch] }
        out.push(r)
        next.set(key, r)
      }
      x += w
    }
    open.clear()
    next.forEach((v, k) => open.set(k, v))
  })
  byPal.set(palette, out)
  return out
}

export const frameWidth = (f: Frame) => f.reduce((m, r) => Math.max(m, r.length), 0)
export const frameHeight = (f: Frame) => f.length

/** Rects only (use inside your own <svg>/<g>). */
export function PixelRects({ frame, palette }: { frame: Frame; palette: Palette }) {
  const rects = useMemo(() => frameRuns(frame, palette), [frame, palette])
  return (
    <>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </>
  )
}

/** A movable layer: outer <g> takes className/style (CSS transforms), inner <g> the static x/y offset. */
export function PixelLayer({
  frame,
  palette,
  x = 0,
  y = 0,
  className,
  style,
}: {
  frame: Frame
  palette: Palette
  x?: number
  y?: number
  className?: string
  style?: CSSProperties
}) {
  return (
    <g className={className} style={style}>
      <g transform={x || y ? `translate(${x} ${y})` : undefined}>
        <PixelRects frame={frame} palette={palette} />
      </g>
    </g>
  )
}

/** SVG wrapper with a w×h pixel viewBox, crisp edges, and a pixel size in CSS px. */
export function PixelSvg({
  w,
  h,
  size,
  className,
  style,
  children,
  title,
}: {
  w: number
  h: number
  size?: number
  className?: string
  style?: CSSProperties
  children: ReactNode
  title?: string
}) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={size}
      height={size ? (size * h) / w : undefined}
      shapeRendering="crispEdges"
      className={className}
      style={{ display: 'block', overflow: 'visible', ...style }}
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {children}
    </svg>
  )
}

/** Single-frame convenience renderer. */
export function PixelSprite({
  frame,
  palette,
  size = 64,
  className,
}: {
  frame: Frame
  palette: Palette
  size?: number
  className?: string
}) {
  return (
    <PixelSvg w={frameWidth(frame)} h={frameHeight(frame)} size={size} className={className}>
      <PixelRects frame={frame} palette={palette} />
    </PixelSvg>
  )
}

/** Flatten layers (with x/y offsets) into one frame; later layers paint over earlier ones. */
export function composeFrames(
  layers: { frame: Frame; x?: number; y?: number }[],
  w: number,
  h: number,
): Frame {
  const g = new Grid(w, h)
  for (const l of layers) g.stamp(l.frame, l.x ?? 0, l.y ?? 0)
  return g.rows()
}

export function flipX(frame: Frame): Frame {
  return frame.map((r) => [...r].reverse().join(''))
}

/* ------------------------------------------------------------------ */
/* Procedural drawing grid — builds frames (string rows) in code.      */
/* ------------------------------------------------------------------ */
export class Grid {
  cells: string[][]
  constructor(
    public w: number,
    public h: number,
  ) {
    this.cells = Array.from({ length: h }, () => Array<string>(w).fill('.'))
  }
  inb(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h
  }
  get(x: number, y: number) {
    return this.inb(x, y) ? this.cells[y][x] : '.'
  }
  set(x: number, y: number, ch: string) {
    if (this.inb(x, y)) this.cells[y][x] = ch
  }
  /** Set only when the pixel is still empty. */
  setIfEmpty(x: number, y: number, ch: string) {
    if (this.get(x, y) === '.') this.set(x, y, ch)
  }
  rect(x: number, y: number, w: number, h: number, ch: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ch)
  }
  /** Fill every pixel whose centre satisfies `inside`; colour from `color` (return '.' to skip). */
  fill(
    inside: (px: number, py: number, x: number, y: number) => boolean,
    color: string | ((px: number, py: number, x: number, y: number) => string),
  ) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const px = x + 0.5
        const py = y + 0.5
        if (!inside(px, py, x, y)) continue
        const c = typeof color === 'string' ? color : color(px, py, x, y)
        if (c !== '.') this.set(x, y, c)
      }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, color: Parameters<Grid['fill']>[1]) {
    this.fill((px, py) => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1, color)
  }
  line(x0: number, y0: number, x1: number, y1: number, ch: string) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= n; i++)
      this.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), ch)
  }
  /** Paint rows of a frame at an offset; '.' is transparent. */
  stamp(frame: Frame, ox = 0, oy = 0) {
    frame.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        if (ch !== '.' && ch !== ' ') this.set(ox + i, oy + j, ch)
      }),
    )
  }
  /** Add `ch` on empty pixels 4-adjacent (or 8-adjacent) to filled ones. */
  outline(ch: string, diag = false) {
    const add: [number, number][] = []
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.cells[y][x] !== '.') continue
        const n = [this.get(x - 1, y), this.get(x + 1, y), this.get(x, y - 1), this.get(x, y + 1)]
        if (diag) n.push(this.get(x - 1, y - 1), this.get(x + 1, y - 1), this.get(x - 1, y + 1), this.get(x + 1, y + 1))
        if (n.some((c) => c !== '.')) add.push([x, y])
      }
    add.forEach(([x, y]) => this.set(x, y, ch))
  }
  /** Copy the left half onto the right half (perfect symmetry). */
  mirror() {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w >> 1; x++) this.cells[y][this.w - 1 - x] = this.cells[y][x]
  }
  clear(x: number, y: number, w: number, h: number) {
    this.rect(x, y, w, h, '.')
  }
  rows(): Frame {
    return this.cells.map((r) => r.join(''))
  }
}

/* ------------------------------------------------------------------ */
/* Hooks shared by the sprites                                         */
/* ------------------------------------------------------------------ */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

/** Inject a <style> block once per id. */
export function useInjectStyle(id: string, css: string) {
  useEffect(() => {
    if (document.getElementById(id)) return
    const el = document.createElement('style')
    el.id = id
    el.textContent = css
    document.head.appendChild(el)
  }, [id, css])
}

/** True for `holdMs` every 3–6 s; never while `enabled` is false. */
export function useBlink(enabled: boolean, holdMs = 120): boolean {
  const [blink, setBlink] = useState(false)
  useEffect(() => {
    if (!enabled) {
      setBlink(false)
      return
    }
    let t: ReturnType<typeof setTimeout>
    const schedule = () => {
      t = setTimeout(
        () => {
          setBlink(true)
          t = setTimeout(() => {
            setBlink(false)
            schedule()
          }, holdMs)
        },
        3000 + Math.random() * 3000,
      )
    }
    schedule()
    return () => clearTimeout(t)
  }, [enabled, holdMs])
  return blink
}
