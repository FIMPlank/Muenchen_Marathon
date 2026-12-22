import { useId } from 'react'
import type { JerseyId } from '../../lib/jerseys'

const BODY: Record<JerseyId, { fill: string; trim: string; ink: string }> = {
  rojo: { fill: '#d6252b', trim: '#8f1519', ink: '#fff4e0' },
  lunares: { fill: '#fbf7ee', trim: '#d6252b', ink: '#d6252b' },
  verde: { fill: '#1f9d55', trim: '#116a37', ink: '#eaffe9' },
  blanco: { fill: '#fbfaf6', trim: '#9aa3b2', ink: '#3a4254' },
  farolillo: { fill: '#b11a24', trim: '#5e0d13', ink: '#ffd9c2' },
}

/** Retro cycling jersey (SVG): rojo · lunares (white with red polka dots) · verde · blanco · farolillo (red lantern) */
export function JerseyIcon({ id, size = 96, className = '' }: { id: JerseyId; size?: number; className?: string }) {
  const c = BODY[id]
  const uid = useId().replace(/:/g, '')
  const body = 'M30 10 L44 6 Q60 16 76 6 L90 10 L112 34 L98 50 L88 42 L88 106 Q60 114 32 106 L32 42 L22 50 L8 34 Z'
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} role="img" aria-hidden>
      <defs>
        <clipPath id={`j${uid}`}>
          <path d={body} />
        </clipPath>
      </defs>
      <ellipse cx="60" cy="114" rx="40" ry="3.5" fill="rgba(0,0,0,.25)" />
      <path d={body} fill={c.fill} />
      <g clipPath={`url(#j${uid})`}>
        {id === 'lunares' &&
          [...Array(6)].flatMap((_, r) =>
            [...Array(6)].map((__, k) => <circle key={`${r}-${k}`} cx={14 + k * 18 + (r % 2) * 9} cy={16 + r * 18} r="5.2" fill="#d6252b" />),
          )}
        {id === 'rojo' && <rect x="0" y="60" width="120" height="7" fill={c.ink} opacity=".9" />}
        {id === 'verde' && <path d="M0 84 Q60 66 120 84 L120 94 Q60 76 0 94 Z" fill={c.ink} opacity=".85" />}
        {id === 'blanco' && <rect x="0" y="60" width="120" height="5" fill="#2f6fd6" />}
        {id === 'farolillo' && (
          <g transform="translate(60 72)">
            <rect x="-6" y="-14" width="12" height="4" rx="1" fill={c.ink} />
            <rect x="-9" y="-10" width="18" height="20" rx="5" fill="#ffb23e" />
            <rect x="-9" y="8" width="18" height="3" rx="1" fill={c.ink} />
          </g>
        )}
        {/* shading */}
        <path d="M88 42 L88 106 Q60 114 32 106 L32 42 L22 50 L8 34 L2 34 L2 120 L118 120 L118 34 L112 34 L98 50 Z" fill="rgba(0,0,0,.08)" />
        <path d="M32 42 L32 106 L40 108 L40 44 Z" fill="rgba(255,255,255,.14)" />
      </g>
      {/* sleeve cuffs, collar, zipper */}
      <path d="M8 34 L22 50" stroke={c.trim} strokeWidth="5" strokeLinecap="round" />
      <path d="M112 34 L98 50" stroke={c.trim} strokeWidth="5" strokeLinecap="round" />
      <path d="M44 6 Q60 16 76 6" fill="none" stroke={c.trim} strokeWidth="4" strokeLinecap="round" />
      <path d="M60 14 L60 52" stroke={c.trim} strokeWidth="2" />
      <circle cx="60" cy="52" r="2.2" fill={c.trim} />
      <path d={body} fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}
