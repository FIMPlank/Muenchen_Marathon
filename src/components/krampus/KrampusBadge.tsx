import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'

/** little horned "KRAMPUS" tag next to the last-placed runner (München edition: "Der Rote", red-card tag) */
export function KrampusBadge({ className = '' }: { className?: string }) {
  const t = useT()
  const muc = useApp((s) => s.edition) === 'muenchen'
  if (muc)
    return (
      <span
        className={`loewen-rote inline-flex items-center gap-1.5 rounded-full border-2 border-[#ffd9d4] bg-[#d3201a] py-0.5 pl-1 pr-2 lw-pixel text-[0.58rem] uppercase tracking-[0.08em] text-white ${className}`}
        data-testid="loewen-rote-badge"
      >
        <PixelNose />
        <span>{t('krampusBadge')}</span>
        <span className="loewen-rote-tag -mr-1 rounded-full bg-[#fff3a8] px-1.5 py-px text-[0.5rem] text-[#7a0d08]">{t('ultrasRedLantern')}</span>
      </span>
    )
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-race-600 px-2 py-0.5 font-condensed text-[0.6rem] tracking-[0.14em] text-white shadow-[0_0_12px_rgba(224,20,10,.6)] ${className}`}>
      <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden>
        <path d="M2 9 C0 6 0 3 1.5 0.5 C2 3 3 5 4.5 6Z M10 9 C12 6 12 3 10.5 0.5 C10 3 9 5 7.5 6Z" fill="currentColor" />
      </svg>
      {t('krampusBadge')}
    </span>
  )
}

/** mocking pixel clown nose / tomato sticker (own pixel art) */
function PixelNose() {
  const rows = ['..ggg..', '.rrrrr.', 'rrwrrrr', 'rwwrrrr', 'rrrrrdr', '.rrrdd.', '..ddd..']
  const col: Record<string, string> = { r: '#ff3b30', d: '#8f0f0a', w: '#ffd0c8', g: '#3fbf4f' }
  return (
    <svg width="14" height="14" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden className="shrink-0 -rotate-12 drop-shadow-[0_1px_0_rgba(0,0,0,.5)]">
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={col[c]} />)))}
    </svg>
  )
}
