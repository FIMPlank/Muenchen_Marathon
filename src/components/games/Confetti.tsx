import { useMemo } from 'react'

const COLORS = ['#ff3d2e', '#3e9bf7', '#f3eee4', '#f6c552', '#6db7ff', '#ff6a55']

/** Lightweight CSS confetti burst. Remount (change `burst`) to replay. Hidden under reduced motion (global rule). */
export function Confetti({ burst }: { burst: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2 + Math.random() * 0.4
        const d = 90 + Math.random() * 120
        return {
          x: `${Math.cos(a) * d}px`,
          y: `${Math.sin(a) * d + 60}px`,
          r: `${Math.round(Math.random() * 720 - 360)}deg`,
          c: COLORS[i % COLORS.length],
          delay: `${Math.random() * 80}ms`,
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [burst],
  )
  if (!burst) return null
  return (
    <div key={burst} className="g-confetti pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
      {bits.map((b, i) => (
        <span key={i} style={{ background: b.c, animationDelay: b.delay, ['--x' as string]: b.x, ['--y' as string]: b.y, ['--r' as string]: b.r }} />
      ))}
    </div>
  )
}
