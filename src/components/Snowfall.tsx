import { useEffect, useRef } from 'react'
import { useApp } from '../store/appStore'

/**
 * Barely-there snowfall: ~28 fine paper-coloured specks in two depth layers, falling slowly with a
 * gentle sway. Low alpha so text stays crisp. Pauses when the tab is hidden; off for reduced motion.
 */
type P = { x: number; y: number; r: number; vy: number; phase: number; amp: number; a: number; burst?: boolean }

export function Snowfall() {
  // no snow at all in Krampus-Modus (embers instead)
  const krampus = useApp((s) => s.krampusActive)
  const muc = useApp((s) => s.edition) === 'muenchen' // summer: no snow
  return krampus || muc ? null : <SnowCanvas />
}

/** shake → a dense ~4 s flurry on top of the ambient snow */
function SnowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let w = 0
    let h = 0
    let raf = 0
    let last = performance.now()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const count = Math.round(Math.min(32, Math.max(16, (w * h) / 38000)))
    const make = (y?: number): P => {
      const near = Math.random() < 0.3
      return {
        x: Math.random() * w,
        y: y ?? Math.random() * h,
        r: near ? 1.1 + Math.random() * 0.7 : 0.5 + Math.random() * 0.5,
        vy: near ? 14 + Math.random() * 8 : 6 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        amp: 6 + Math.random() * 14,
        a: near ? 0.22 + Math.random() * 0.12 : 0.1 + Math.random() * 0.12,
      }
    }
    const ps: P[] = Array.from({ length: count }, () => make())
    const burst = () => {
      for (let i = 0; i < 160; i++) {
        const near = Math.random() < 0.45
        ps.push({
          x: Math.random() * w,
          y: -h * 0.15 + Math.random() * h * 0.85,
          r: near ? 1.8 + Math.random() * 2 : 0.8 + Math.random() * 1,
          vy: near ? 120 + Math.random() * 90 : 60 + Math.random() * 60,
          phase: Math.random() * Math.PI * 2,
          amp: 10 + Math.random() * 24,
          a: near ? 0.7 + Math.random() * 0.3 : 0.35 + Math.random() * 0.3,
          burst: true,
        })
      }
      start()
    }
    const unsub = useApp.subscribe((s, prev) => {
      if (s.shakeNonce !== prev.shakeNonce) burst()
    })
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i]
        p.y += p.vy * dt
        p.phase += dt * (p.burst ? 1.6 : 0.6)
        if (p.y > h + 4) {
          if (p.burst) {
            ps.splice(i, 1)
            continue
          }
          Object.assign(p, make(-4))
        }
        const x = p.x + Math.sin(p.phase) * p.amp
        ctx.globalAlpha = p.a
        ctx.fillStyle = '#f3eee4'
        ctx.beginPath()
        ctx.arc(x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    const start = (): void => {
      cancelAnimationFrame(raf)
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const onVis = () => (document.hidden ? cancelAnimationFrame(raf) : start())
    start()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      unsub()
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[1] h-full w-full" />
}
