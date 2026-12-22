import { useId } from 'react'
import { useT } from '../../i18n'

/**
 * Costa Blanca Classic hero poster (own artwork): sun rays over the Montgó ridge, sea stripes,
 * a palm, a road with a lone rider and a red/yellow stripe. Pure SVG, scales with its box.
 */
export function CostaPoster({ className = '' }: { className?: string }) {
  const t = useT()
  const uid = useId().replace(/:/g, '')
  const cx = 200
  const cy = 232
  const rays = Array.from({ length: 28 }, (_, i) => {
    if (i % 2) return null
    const a0 = (i / 28) * Math.PI * 2
    const a1 = ((i + 1) / 28) * Math.PI * 2
    const R = 560
    return `${cx},${cy} ${(cx + Math.cos(a0) * R).toFixed(1)},${(cy + Math.sin(a0) * R).toFixed(1)} ${(cx + Math.cos(a1) * R).toFixed(1)},${(cy + Math.sin(a1) * R).toFixed(1)}`
  }).filter(Boolean) as string[]
  const waves = [
    [30, 366, 120],
    [160, 366, 80],
    [270, 372, 100],
    [60, 382, 90],
    [200, 388, 130],
    [20, 398, 70],
    [120, 404, 110],
    [280, 402, 90],
  ]
  return (
    <svg viewBox="0 0 400 520" className={className} role="img" aria-label="Costa Blanca Classic" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id={`sky${uid}`}>
          <rect x="8" y="8" width="384" height="344" />
        </clipPath>
        <clipPath id={`frame${uid}`}>
          <rect x="8" y="8" width="384" height="504" rx="3" />
        </clipPath>
        <pattern id={`dots${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="3.5" cy="3.5" r="1.25" fill="#15233f" />
        </pattern>
        <linearGradient id={`fade${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id={`m${uid}`}>
          <rect width="400" height="520" fill={`url(#fade${uid})`} />
        </mask>
      </defs>
      <g clipPath={`url(#frame${uid})`}>
        <rect width="400" height="520" fill="#f7edd3" />
        {/* sun rays */}
        <g clipPath={`url(#sky${uid})`}>
          {rays.map((p, i) => (
            <polygon key={i} points={p} fill="#f6c945" opacity=".42" />
          ))}
          <circle cx={cx} cy={cy} r="92" fill="#f6c945" opacity=".55" />
          <circle cx={cx} cy={cy} r="74" fill="#f08a24" />
          <circle cx={cx} cy={cy} r="74" fill={`url(#dots${uid})`} opacity=".22" mask={`url(#m${uid})`} />
          {/* far ridge */}
          <path d="M0 318 52 288 98 306 150 262 214 308 268 276 330 304 400 280V352H0Z" fill="#0f8b9b" opacity=".9" />
          {/* Montgó */}
          <path d="M0 338 64 306 118 272 160 238 192 226 214 244 246 250 280 284 330 312 400 326V352H0Z" fill="#15233f" />
          <path d="M192 226 214 244 246 250 232 258 210 252 196 262 176 244Z" fill="#2c4068" />
        </g>
        {/* sea */}
        <rect x="0" y="352" width="400" height="66" fill="#0f8b9b" />
        {waves.map(([x, y, w], i) => (
          <rect key={i} x={x} y={y} width={w} height="3.2" rx="1.6" fill="#f7edd3" opacity={0.75 - (i % 3) * 0.15} />
        ))}
        <rect x="0" y="352" width="400" height="66" fill={`url(#dots${uid})`} opacity=".14" />
        {/* sand + road */}
        <rect x="0" y="418" width="400" height="16" fill="#f1d49c" />
        <rect x="0" y="434" width="400" height="62" fill="#e08c52" />
        <rect x="0" y="434" width="400" height="62" fill={`url(#dots${uid})`} opacity=".16" />
        <path d="M0 466H400" stroke="#f7edd3" strokeWidth="3" strokeDasharray="22 16" />
        {/* palm */}
        <g fill="#15233f">
          <path d="M330 436C334 408 326 378 314 346L322 344C336 376 344 408 340 436Z" />
          <path d="M318 346C300 330 280 334 266 346 288 340 302 342 318 346Z" />
          <path d="M318 346C312 322 330 306 352 310 334 314 324 328 318 346Z" />
          <path d="M318 346C336 330 362 336 372 356 354 346 336 344 318 346Z" />
          <path d="M318 346C296 318 270 318 256 330 280 326 300 334 318 346Z" opacity=".9" />
          <path d="M318 346C326 338 342 346 346 368 334 354 326 350 318 346Z" />
        </g>
        {/* rider */}
        <g transform="translate(112 450)" fill="none" stroke="#15233f" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="-26" cy="0" r="17" strokeWidth="3" />
          <circle cx="26" cy="0" r="17" strokeWidth="3" />
          <path d="M-26 0 -6 -22 20 -22 26 0M-6 -22 -12 0 8 0 20 -22M-12 0H8" strokeWidth="2.6" />
          <path d="M-8 -24 6 -44 22 -40M6 -44 10 -24" stroke="#c8281e" strokeWidth="5.5" />
          <path d="M6 -44 20 -50" stroke="#15233f" strokeWidth="3" />
          <circle cx="24" cy="-54" r="6.2" fill="#f7edd3" />
          <path d="M-10 -22 2 -12 4 0" strokeWidth="3.4" />
        </g>
        {/* bottom stripes + caption */}
        <rect x="0" y="496" width="400" height="6" fill="#c8281e" />
        <rect x="0" y="502" width="400" height="6" fill="#f6c945" />
        <rect x="0" y="508" width="400" height="6" fill="#c8281e" />
        {/* tag */}
        <g transform="translate(22 24)">
          <rect width="150" height="26" fill="#15233f" />
          <text x="10" y="17.5" fontSize="12.5" fontWeight="800" letterSpacing="2.2" fill="#f7edd3" style={{ fontFamily: 'var(--font-sans)', fontStretch: '80%' }}>
            {t('cbcPosterTag').toUpperCase()}
          </text>
        </g>
        <text x="378" y="46" textAnchor="end" fontSize="12" fontWeight="700" letterSpacing="2" fill="#15233f" style={{ fontFamily: 'var(--font-sans)', fontStretch: '80%' }}>
          {t('cbcPosterSub').toUpperCase()}
        </text>
        {/* grain */}
        <rect width="400" height="520" fill={`url(#dots${uid})`} opacity=".05" />
      </g>
      <rect x="8" y="8" width="384" height="504" rx="3" fill="none" stroke="#15233f" strokeWidth="3" />
    </svg>
  )
}
