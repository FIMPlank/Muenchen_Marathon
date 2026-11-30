import { useEffect, useRef } from 'react'
import { useApp } from '../../store/appStore'

/**
 * Krampus-Modus atmosphere: a few slow ambient embers drifting up,
 * and on shake a fiery burst of glowing sparks from the bottom edge.
 */
type E = { x: number; y: number; r: number; vx: number; vy: number; life: number; max: number; hue: number; burst: boolean }

export function Embers() {
  const krampus = useApp((s) => s.krampusActive && s.edition === 'christkindl')
  return krampus ? <EmberCanvas /> : null
}

function EmberCanvas() {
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
    const make = (burst: boolean): E => {
      const max = burst ? 1.6 + Math.random() * 1.8 : 6 + Math.random() * 6
      return {
        x: Math.random() * w,
        y: h + 6 + (burst ? Math.random() * 40 : Math.random() * h),
        r: burst ? 1.2 + Math.random() * 2.6 : 0.8 + Math.random() * 1.2,
        vx: (Math.random() - 0.5) * (burst ? 120 : 14),
        vy: -(burst ? 260 + Math.random() * 380 : 14 + Math.random() * 22),
        life: 0,
        max,
        hue: 8 + Math.random() * 30,
        burst,
      }
    }
    const es: E[] = Array.from({ length: 10 }, () => make(false))
    const burst = () => {
      for (let i = 0; i < 140; i++) es.push(make(true))
    }
    const unsub = useApp.subscribe((s, prev) => {
      if (s.shakeNonce !== prev.shakeNonce) burst()
    })
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = es.length - 1; i >= 0; i--) {
        const e = es[i]
        e.life += dt
        e.x += e.vx * dt + Math.sin((e.life + i) * 3) * (e.burst ? 0.6 : 0.3)
        e.y += e.vy * dt
        e.vy *= e.burst ? 0.985 : 1
        const k = 1 - e.life / e.max
        if (k <= 0 || e.y < -10) {
          if (e.burst) es.splice(i, 1)
          else Object.assign(e, make(false), { y: h + 6 })
          continue
        }
        const a = (e.burst ? 0.95 : 0.35) * Math.max(0, k)
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4)
        g.addColorStop(0, `hsla(${e.hue + 20}, 100%, 70%, ${a})`)
        g.addColorStop(0.4, `hsla(${e.hue}, 100%, 50%, ${a * 0.6})`)
        g.addColorStop(1, `hsla(${e.hue}, 100%, 40%, 0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2)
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
      unsub()
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return <canvas ref={ref} aria-hidden data-testid="embers" className="pointer-events-none fixed inset-0 z-[1600] h-full w-full" />
}
