import { useEffect, useRef } from 'react'
import { onUltra, prefersReducedMotion } from './events'

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; spr: 0 | 1 | 2; kind: 0 | 1; col: string }
const MAX_SMOKE = 64
const MAX_SPARK = 90
const SCALE = 3 // canvas is rendered at 1/3 resolution and scaled up pixelated

function sprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, `rgba(${rgb},0.9)`)
  grad.addColorStop(0.5, `rgba(${rgb},0.38)`)
  grad.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return c
}

/** blue/white flare smoke drifting up from the terrace + sparks. Capped, ~30 fps, pauses when hidden, static on reduced motion. */
export function PyroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const sprites = [sprite('90,160,230'), sprite('226,242,255'), sprite('60,120,210')]
    const smoke: P[] = []
    const sparks: P[] = []
    const reduced = prefersReducedMotion()
    let W = 0
    let H = 0
    let boostUntil = 0
    let raf = 0
    let last = 0
    let clock = 0

    const resize = () => {
      W = Math.ceil(window.innerWidth / SCALE)
      H = Math.ceil(window.innerHeight / SCALE)
      cv.width = W
      cv.height = H
      if (reduced) staticFrame()
    }
    const spawnSmoke = (x: number) => {
      if (smoke.length >= MAX_SMOKE) return
      const r = Math.random()
      smoke.push({
        x: x + (Math.random() - 0.5) * 8,
        y: H + 6,
        vx: (Math.random() - 0.5) * 6,
        vy: -(7 + Math.random() * 14),
        life: 0,
        max: 4 + Math.random() * 4,
        size: 12 + Math.random() * 14,
        spr: r < 0.45 ? 0 : r < 0.8 ? 1 : 2,
        kind: 0,
        col: '',
      })
    }
    const spawnSpark = (x: number, power = 1) => {
      if (sparks.length >= MAX_SPARK) return
      const cols = ['#ffffff', '#cfe6ff', '#7fb9f2', '#ffb938']
      sparks.push({
        x,
        y: H - 2,
        vx: (Math.random() - 0.5) * 38 * power,
        vy: -(34 + Math.random() * 60 * power),
        life: 0,
        max: 0.8 + Math.random() * 1.1,
        size: 1,
        spr: 0,
        kind: 1,
        col: cols[(Math.random() * cols.length) | 0],
      })
    }
    const emitters = () => [0.1, 0.36, 0.64, 0.9].map((f, i) => W * f + Math.sin(clock * 0.5 + i * 2) * W * 0.04)

    const step = (dt: number) => {
      clock += dt
      const boost = performance.now() < boostUntil
      for (const ex of emitters()) {
        if (Math.random() < (boost ? 0.9 : 0.34)) spawnSmoke(ex)
        if (Math.random() < (boost ? 0.7 : 0.04)) spawnSpark(ex, boost ? 1.4 : 1)
      }
      for (const arr of [smoke, sparks]) {
        for (let i = arr.length - 1; i >= 0; i--) {
          const p = arr[i]
          p.life += dt
          if (p.life >= p.max) {
            arr.splice(i, 1)
            continue
          }
          p.x += p.vx * dt
          p.y += p.vy * dt
          if (p.kind === 1) p.vy += 70 * dt
          else p.size += 5 * dt
        }
      }
    }
    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      for (const p of smoke) {
        const k = p.life / p.max
        ctx.globalAlpha = Math.min(1, k * 5) * (1 - k) * 0.5
        ctx.drawImage(sprites[p.spr], p.x - p.size, p.y - p.size, p.size * 2, p.size * 2)
      }
      ctx.globalAlpha = 1
      for (const p of sparks) {
        ctx.fillStyle = p.col
        ctx.fillRect(p.x | 0, p.y | 0, 1, 1)
      }
    }
    const staticFrame = () => {
      smoke.length = 0
      for (let s = 0; s < 70; s++) {
        for (const ex of emitters()) if (Math.random() < 0.3) spawnSmoke(ex)
        step(0.12)
      }
      sparks.length = 0
      draw()
    }
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      if (t - last < 33) return // ~30 fps
      const dt = Math.min((t - last) / 1000, 0.1)
      last = t
      step(dt)
      draw()
    }
    const start = () => {
      if (!raf && !reduced && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }
    const onVis = () => (document.hidden ? stop() : start())
    resize()
    start()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVis)
    const offGoal = onUltra('goal', () => {
      boostUntil = performance.now() + 2600
      for (let i = 0; i < 40; i++) spawnSpark(Math.random() * W, 1.6)
    })
    return () => {
      stop()
      offGoal()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return <canvas ref={ref} className="lw-pyro" aria-hidden />
}
