import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../ultras/events'
import { onBz } from './events'

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; col: string; ph: number; kind: 0 | 1 | 2 }
const MAX_BUB = 70
const MAX_CONF = 70
const MAX_PRE = 7
const SCALE = 3 // rendered at 1/3 resolution, scaled up pixelated
const PRETZEL = ['.bb.bb.', 'b..b..b', 'bb.b.bb', '.bbbbb.', '..b.b..']
const CONF = ['#ffd45a', '#f6b72a', '#fff3c4', '#ffe18a', '#7fcdff']

/** rising beer-foam bubbles + golden confetti + occasional pixel pretzel sparks. Capped, ~30 fps, pauses when hidden, static on reduced motion. */
export function BierzeltCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const parts: P[] = []
    const reduced = prefersReducedMotion()
    let W = 0
    let H = 0
    let boostUntil = 0
    let raf = 0
    let last = 0
    let clock = 0
    let nextPretzel = 2

    const count = (k: number) => parts.reduce((n, p) => n + (p.kind === k ? 1 : 0), 0)
    const spawnBubble = (x = Math.random() * W, y = H + 4) => {
      if (count(0) >= MAX_BUB) return
      parts.push({ x, y, vx: 0, vy: -(8 + Math.random() * 16), life: 0, max: 5 + Math.random() * 6, r: 1 + Math.random() * 3, col: '', ph: Math.random() * 6.28, kind: 0 })
    }
    const spawnConf = (x = Math.random() * W, y = -3) => {
      if (count(1) >= MAX_CONF) return
      parts.push({ x, y, vx: (Math.random() - 0.5) * 8, vy: 5 + Math.random() * 9, life: 0, max: 9 + Math.random() * 8, r: 1, col: CONF[(Math.random() * CONF.length) | 0], ph: Math.random() * 6.28, kind: 1 })
    }
    const spawnPretzel = (x = Math.random() * W, power = 1) => {
      if (count(2) >= MAX_PRE) return
      parts.push({ x, y: H - 4, vx: (Math.random() - 0.5) * 30 * power, vy: -(55 + Math.random() * 45) * power, life: 0, max: 2.4, r: 1, col: '', ph: 0, kind: 2 })
    }
    const step = (dt: number) => {
      clock += dt
      const boost = performance.now() < boostUntil
      if (Math.random() < (boost ? 0.9 : 0.35)) spawnBubble()
      if (Math.random() < (boost ? 0.8 : 0.16)) spawnConf()
      nextPretzel -= dt
      if (nextPretzel <= 0) {
        spawnPretzel()
        nextPretzel = 6 + Math.random() * 9
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.life += dt
        if (p.life >= p.max || p.y < -12 || p.y > H + 12) {
          parts.splice(i, 1)
          continue
        }
        if (p.kind === 0) {
          p.x += Math.sin(clock * 2 + p.ph) * 6 * dt
          p.y += p.vy * dt
        } else if (p.kind === 1) {
          p.x += (p.vx + Math.sin(clock * 1.6 + p.ph) * 5) * dt
          p.y += p.vy * dt
        } else {
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.vy += 85 * dt
        }
      }
    }
    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      for (const p of parts) {
        const k = p.life / p.max
        if (p.kind === 0) {
          ctx.globalAlpha = Math.min(1, k * 6) * (1 - k * 0.7) * 0.7
          ctx.strokeStyle = '#fff3c4'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(p.x | 0, p.y | 0, p.r, 0, 6.283)
          ctx.stroke()
          ctx.fillStyle = '#ffffff'
          ctx.fillRect((p.x - p.r * 0.4) | 0, (p.y - p.r * 0.4) | 0, 1, 1)
        } else if (p.kind === 1) {
          ctx.globalAlpha = Math.min(1, k * 8) * (1 - k * 0.5)
          ctx.fillStyle = p.col
          const flip = Math.sin(clock * 6 + p.ph) > 0
          ctx.fillRect(p.x | 0, p.y | 0, flip ? 2 : 1, flip ? 1 : 2)
        } else {
          ctx.globalAlpha = Math.min(1, (1 - k) * 3)
          ctx.fillStyle = '#c47a2c'
          PRETZEL.forEach((row, y) => [...row].forEach((c, x) => c === 'b' && ctx.fillRect((p.x | 0) + x - 3, (p.y | 0) + y - 2, 1, 1)))
          ctx.fillStyle = '#fff3c4'
          ctx.fillRect((p.x | 0) - 1, (p.y | 0) - 1, 1, 1)
          ctx.fillRect((p.x | 0) + 2, (p.y | 0), 1, 1)
        }
      }
      ctx.globalAlpha = 1
    }
    const staticFrame = () => {
      parts.length = 0
      for (let s = 0; s < 90; s++) {
        if (Math.random() < 0.8) spawnBubble(undefined, Math.random() * H)
        if (Math.random() < 0.5) spawnConf(undefined, Math.random() * H)
      }
      parts.forEach((p) => (p.life = p.max * 0.4))
      draw()
    }
    const resize = () => {
      W = Math.ceil(window.innerWidth / SCALE)
      H = Math.ceil(window.innerHeight / SCALE)
      cv.width = W
      cv.height = H
      if (reduced) staticFrame()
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
    const off = onBz('any', () => {
      boostUntil = performance.now() + 2600
      for (let i = 0; i < 26; i++) spawnConf(Math.random() * W, Math.random() * H * 0.3)
      for (let i = 0; i < 4; i++) spawnPretzel(Math.random() * W, 1.3)
    })
    return () => {
      stop()
      off()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return <canvas ref={ref} className="bz-canvas" aria-hidden />
}
