import { useId } from 'react'
import { useApp } from '../../store/appStore'
import { EVENT } from '../../lib/brand'
import { useT } from '../../i18n'

/**
 * Event wordmark. "compact" = one line for headers; "stacked" = hero lockup.
 * Wide heavy grotesk + race-red rule + editorial serif city line.
 */
export function Wordmark({ variant = 'compact', className = '' }: { variant?: 'compact' | 'rail' | 'stacked'; className?: string }) {
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const t = useT()
  const [l1, l2] = cbc ? ['Costa Blanca', 'Classic'] : muc ? ['München', 'Marathon'] : ['Christkindl', 'Marathon']
  const yr = cbc ? '2027' : EVENT.year
  if (variant === 'rail')
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <Mark size={40} />
        <div className="leading-none">
          <div className="font-display text-[1.02rem] leading-[0.95]">{l1}<br />{l2}</div>
          <div className="mt-1.5 font-serif text-[0.9rem] leading-none text-muted">{cbc ? 'Dénia · ' : muc ? `${t('muenchenEyebrow').split(' · ')[1]} ` : 'München · '}{yr}</div>
        </div>
      </div>
    )
  if (variant === 'compact')
    return (
      <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
        <Mark size={32} />
        <div className={`min-w-0 font-display leading-[0.98] tracking-[-0.005em] ${muc ? 'text-[0.95rem]' : cbc ? 'cbc-wm text-[0.8rem]' : 'text-[0.82rem]'}`}>
          <span className={cbc ? 'whitespace-nowrap' : undefined}>{l1}</span>
          <br />
          {l2} <span className="font-serif text-[0.95rem] normal-case text-muted">’{yr.slice(2)}</span>
        </div>
      </div>
    )
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <Mark size={44} />
        <div className="eyebrow !text-paper-dim">
          {cbc ? t('cbcEyebrow') : muc ? `${t('muenchenEyebrow')} ${EVENT.year}` : `${EVENT.city} · Advent ${EVENT.year}`}
        </div>
      </div>
      <h1 className={`mt-5 font-display text-[clamp(3.1rem,12vw,7.5rem)] ${muc ? 'fx-logo' : ''}`}>
        {l1}
        <br />
        <span className="relative inline-block">
          {l2}
          <span className={`absolute -bottom-2 left-0 h-[0.09em] bg-race-500 ${muc ? 'fx-logo-rule w-full' : 'w-[38%]'}`} aria-hidden />
        </span>
      </h1>
    </div>
  )
}

/** Monogram: Bavarian lozenge split blue/white with a red finish dot. Krampus-Modus: horns + glowing eyes. */
export function Mark({ size = 32 }: { size?: number }) {
  const active = useApp((s) => s.krampusActive)
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const krampus = active && !muc && !cbc
  const gid = useId().replace(/:/g, '')
  if (cbc) return <CostaMark size={size} />
  if (muc && active) return <LionMark size={size} />
  if (muc) return <MassMark size={size} />
  if (krampus)
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0 overflow-visible">
        <defs>
          <filter id={`glow${gid}`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="1.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* horns */}
        <path d="M9 9 C4 3 3 -3 7 -6 C7 0 10 4 14 7Z" fill="#e8dccb" stroke="#3a0b07" strokeWidth=".8" />
        <path d="M31 9 C36 3 37 -3 33 -6 C33 0 30 4 26 7Z" fill="#e8dccb" stroke="#3a0b07" strokeWidth=".8" />
        <rect width="40" height="40" rx="11" fill="#1a0505" stroke="#7a0f0a" strokeWidth="1.2" />
        <path d="M20 6 34 20 20 34 6 20Z" fill="#2b0806" />
        <path d="M20 6 34 20 20 20Z" fill="#b3120a" />
        <path d="M6 20 20 34 20 20Z" fill="#b3120a" />
        {/* eyes */}
        <g filter={`url(#glow${gid})`} className="krampus-eyes">
          <path d="M12.5 17.5 L18 19.2 L13 20.6Z" fill="#ff2a12" />
          <path d="M27.5 17.5 L22 19.2 L27 20.6Z" fill="#ff2a12" />
        </g>
        <circle cx="31" cy="31" r="4.2" fill="#ff3d14" stroke="#1a0505" strokeWidth="1.6" />
      </svg>
    )
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <rect width="40" height="40" rx="11" fill="#f3eee4" />
      <path d="M20 6 34 20 20 34 6 20Z" fill="#0a0d13" />
      <path d="M20 6 34 20 20 20Z" fill="#3e9bf7" />
      <path d="M6 20 20 34 20 20Z" fill="#3e9bf7" />
      <circle cx="31" cy="31" r="4.2" fill="#ff3d2e" stroke="#f3eee4" strokeWidth="1.6" />
    </svg>
  )
}

/** München edition: pixel-art Maßkrug (18×14 grid) with rising foam, on a dark tile */
const KRUG = [
  '...WW.WWW.WW......',
  '..WWWWWWWWWWW.....',
  '..WWWWWWWWWWW.....',
  '..CGGGGGGGGGC.....',
  '..CGYGGGGGGGCCCCC.',
  '..CGYGGGGGGGC...CC',
  '..CGYGGGAGGGC...CC',
  '..CGGGGGGGGGC...CC',
  '..CGGGGGGAGGC...CC',
  '..CGGGGGGGGGC...CC',
  '..CGGGAGGGGGCCCCC.',
  '..CGGGGGGGGGC.....',
  '..CGGGGGGGGGC.....',
  '..CCCCCCCCCCC.....',
]
const KRUG_COL: Record<string, string> = { W: '#fff6dc', C: '#bfe3ff', G: '#ffc21a', Y: '#ffe98a', A: '#e08a00' }
function MassMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="-1 -2 20 18" aria-hidden className="fx-pixel-mark shrink-0 overflow-visible" shapeRendering="crispEdges">
      <rect x="-1" y="-2" width="20" height="18" fill="#170d21" stroke="#6b4590" strokeWidth="0.7" />
      <g transform="translate(0.5 .5)">
        {KRUG.flatMap((row, y) =>
          [...row].map((ch, x) => (ch === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={KRUG_COL[ch]} />)),
        )}
      </g>
    </svg>
  )
}

/** Löwen-Modus: our own simple lion face (geometric mane) in sixty-blue & white. No club crest. */
function LionMark({ size }: { size: number }) {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2
    const r = i % 2 ? 11.8 : 17
    return `${(20 + Math.cos(a) * r).toFixed(2)},${(20.5 + Math.sin(a) * r).toFixed(2)}`
  }).join(' ')
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <rect width="40" height="40" rx="11" fill="#5aa0e6" />
      <polygon points={pts} fill="#fff" stroke="#0e2a4d" strokeWidth="1" strokeLinejoin="round" />
      {/* ears */}
      <circle cx="12.6" cy="12.6" r="2.4" fill="#fff" stroke="#0e2a4d" strokeWidth="1" />
      <circle cx="27.4" cy="12.6" r="2.4" fill="#fff" stroke="#0e2a4d" strokeWidth="1" />
      {/* face */}
      <circle cx="20" cy="21" r="8.6" fill="#dcecfc" stroke="#0e2a4d" strokeWidth="1" />
      <circle cx="16.6" cy="19.2" r="1.3" fill="#0e2a4d" />
      <circle cx="23.4" cy="19.2" r="1.3" fill="#0e2a4d" />
      <path d="M17.6 22.6h4.8L20 25.2Z" fill="#0e2a4d" />
      <path d="M20 25.2v1.6M17.2 27.4c1.2 1 4.4 1 5.6 0" fill="none" stroke="#0e2a4d" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

/** Costa Blanca Classic: Valencia-orange sun over the Montgó ridge, a road wheel in the sea. Own artwork. */
function CostaMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <rect width="40" height="40" rx="11" fill="#15233f" />
      <circle cx="20" cy="16" r="8.5" fill="#f08a24" />
      <path d="M20 4.2v2.4M8.6 8.6l1.7 1.7M31.4 8.6l-1.7 1.7M5 16h2.4M32.6 16H35" stroke="#f6c945" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M0 29 9.5 19.5 14 24 22.5 14.5 40 31V40H0Z" fill="#0f8b9b" />
      <path d="M22.5 14.5 28 20.4 24.6 21.2 22.5 18.9 20.2 22 18.6 20.2Z" fill="#0b6a78" />
      <path d="M0 33.5c5-2.2 8 2.2 13 0s8 2.2 13 0 8 2.2 14 0V40H0Z" fill="#fbf3df" />
      <g transform="translate(29.5 28.6)" fill="none" stroke="#15233f" strokeWidth="1.5">
        <circle r="5.6" fill="#fbf3df" />
        <path d="M0-5.6V5.6M-5.6 0H5.6M-4 -4 4 4M4-4-4 4" strokeWidth=".7" />
        <circle r="1" fill="#15233f" stroke="none" />
      </g>
    </svg>
  )
}
