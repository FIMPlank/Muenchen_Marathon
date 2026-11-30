import { useEffect, useRef } from 'react'

/**
 * Barely-there snowfall: ~28 fine paper-coloured specks in two depth layers, falling slowly with a
 * gentle sway. Low alpha so text stays crisp. Pauses when the tab is hidden; off for reduced motion.
 */
type P = { x: number; y: number; r: number; vy: number; phase: number; amp: number; a: number }

export function Snowfall() {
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
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      for (const p of ps) {
        p.y += p.vy * dt
        p.phase += dt * 0.6
        if (p.y > h + 4) Object.assign(p, make(-4))
        const x = p.x + Math.sin(p.phase) * p.amp
        ctx.globalAlpha = p.a
        ctx.fillStyle = '#f3eee4'
        ctx.beginPath()
        ctx.arc(x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    const start = () => {
      cancelAnimationFrame(raf)
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const onVis = () => (document.hidden ? cancelAnimationFrame(raf) : start())
    start()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[1] h-full w-full" />
}
