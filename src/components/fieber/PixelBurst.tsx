import { useEffect } from 'react'

export interface BurstOpts {
  count?: number
  colors?: string[]
  /** px/frame-ish initial speed */
  speed?: number
  /** particle size in px (snapped to a pixel grid) */
  size?: number
  gravity?: number
  /** lifetime in ms */
  life?: number
  /** radians spread; default full circle */
  angle?: number
  spread?: number
}

interface P { x: number; y: number; vx: number; vy: number; s: number; c: string; born: number; life: number; g: number }

const COLORS = ['#ffc21a', '#ffe27a', '#fff6dc', '#4cc3ff', '#ff2e7a']
let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let parts: P[] = []
let raf = 0
let dpr = 1

function ensure(): boolean {
  if (typeof document === 'undefined') return false
  if (canvas && canvas.isConnected) return !!ctx
  canvas = document.createElement('canvas')
  canvas.className = 'fx-burst'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  ctx = canvas.getContext('2d')
  size()
  window.addEventListener('resize', size)
  return !!ctx
}
function size() {
  if (!canvas) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(window.innerWidth * dpr)
  canvas.height = Math.round(window.innerHeight * dpr)
}
function frame(now: number) {
  if (!ctx || !canvas) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  parts = parts.filter((p) => now - p.born < p.life)
  for (const p of parts) {
    const k = (now - p.born) / p.life
    p.x += p.vx
    p.y += p.vy
    p.vy += p.g
    p.vx *= 0.985
    ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1
    ctx.fillStyle = p.c
    const s = p.s * dpr
    ctx.fillRect(Math.round((p.x * dpr) / s) * s, Math.round((p.y * dpr) / s) * s, s, s)
  }
  ctx.globalAlpha = 1
  raf = parts.length ? requestAnimationFrame(frame) : 0
  if (!parts.length) ctx.clearRect(0, 0, canvas.width, canvas.height)
}

/** Spawn pixel particles at viewport coordinates (x, y). Imperative; works from anywhere. */
export function burst(x: number, y: number, opts: BurstOpts = {}): void {
  if (!ensure()) return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const { count = 22, colors = COLORS, speed = 6, size: sz = 6, gravity = 0.35, life = 800, angle = -Math.PI / 2, spread = Math.PI * 2 } = opts
  const now = performance.now()
  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * spread
    const v = speed * (0.35 + Math.random() * 0.9)
    const p: P = {
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      s: Math.random() < 0.3 ? sz * 1.5 : sz,
      c: colors[(Math.random() * colors.length) | 0],
      born: now,
      life: life * (0.7 + Math.random() * 0.6),
      g: gravity,
    }
    parts.push(p)
  }
  if (!raf) raf = requestAnimationFrame(frame)
}

/** Mount once so the layer exists before the first burst (burst() also creates it lazily). */
export function PixelBurst() {
  useEffect(() => {
    ensure()
  }, [])
  return null
}
