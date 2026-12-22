import { useMemo } from 'react'
import type { Stop } from '../../lib/backend/types'
import { useApp, type StopStatus } from '../../store/appStore'

/**
 * Race-course poster drawn from the real stop coordinates (equirectangular projection).
 * The route animates in; checkpoints are numbered; start/finish labelled.
 * Pure SVG, scales to any width.
 */
export function CoursePoster({
  stops,
  statuses,
  route,
  className = '',
  animate = true,
  labels = true,
}: {
  stops: Stop[]
  statuses?: Record<number, StopStatus>
  route?: { lat: number; lng: number }[]
  className?: string
  animate?: boolean
  labels?: boolean
}) {
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const W = 400
  const H = 520
  const P = 46
  const geo = useMemo(() => {
    const s = [...stops].sort((a, b) => a.order - b.order)
    const pts = route && route.length > 1 ? route : s
    const all = [...pts, ...s]
    const kx = Math.cos(((cbc ? 38.84 : 48.14) * Math.PI) / 180)
    const xs = all.map((p) => p.lng * kx)
    const ys = all.map((p) => p.lat)
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const scale = Math.min((W - P * 2) / (maxX - minX || 1), (H - P * 2) / (maxY - minY || 1))
    const ox = (W - (maxX - minX) * scale) / 2
    const oy = (H - (maxY - minY) * scale) / 2
    const proj = (p: { lat: number; lng: number }) => [ox + (p.lng * kx - minX) * scale, oy + (maxY - p.lat) * scale] as const
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${proj(p)[0].toFixed(1)} ${proj(p)[1].toFixed(1)}`).join(' ')
    return { s, proj, path }
  }, [stops, route, cbc])

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Streckenplan">
      <defs>
        <pattern id="cp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgb(var(--paper-rgb) / .06)" strokeWidth="1" />
        </pattern>
        <linearGradient id="cp-route" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--color-sky-400)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-race-500)' }} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#cp-grid)" />
      {/* north arrow */}
      <g transform={`translate(${W - 26} 30)`} fill="none" stroke="rgb(var(--paper-rgb) / .45)" strokeWidth="1.2">
        <path d="M0 10 0 -10M-4 -5 0 -10 4 -5" />
        <text y="24" textAnchor="middle" fill="rgb(var(--paper-rgb) / .45)" stroke="none" fontSize="9" fontWeight="700" letterSpacing="1.5">N</text>
      </g>
      {/* route: glow + line */}
      <path d={geo.path} fill="none" stroke="var(--color-sky-400)" strokeOpacity=".16" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d={geo.path}
        fill="none"
        stroke="url(#cp-route)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1000}
        strokeDasharray="1000"
        className={animate ? 'animate-draw' : undefined}
        style={{ ['--len' as string]: 1000 }}
      />
      {geo.s.map((st, i) => {
        const [x, y] = geo.proj(st)
        const status = statuses?.[st.id]
        const last = i === geo.s.length - 1
        const first = i === 0
        const fill = status === 'done' ? 'var(--color-sky-500)' : status === 'current' ? 'var(--color-race-500)' : last ? 'var(--color-paper)' : 'var(--color-ink-900)'
        const text = status === 'done' || status === 'current' ? '#fff' : last ? 'var(--color-ink-900)' : 'var(--color-paper)'
        return (
          <g key={st.id} className={animate ? 'stagger' : undefined} style={{ ['--i' as string]: 6 + i }}>
            {status === 'current' && <circle cx={x} cy={y} r="18" fill="var(--color-race-500)" opacity=".22" />}
            <circle cx={x} cy={y} r={last ? 13 : 11} fill={fill} stroke="var(--color-paper)" strokeWidth="1.6" />
            <text x={x} y={y + 3.6} textAnchor="middle" fontSize="10.5" fontWeight="800" fill={text} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {last ? '★' : st.order}
            </text>
            {labels && (first || last) && (
              <text
                x={x + (x > W / 2 ? -18 : 18)}
                y={y + 4}
                textAnchor={x > W / 2 ? 'end' : 'start'}
                fontSize="11"
                fontWeight="800"
                letterSpacing="2"
                fill={first ? 'var(--color-sky-400)' : 'var(--color-race-400)'}
              >
                {first ? 'START' : 'ZIEL'}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
