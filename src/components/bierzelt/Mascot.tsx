/** "Maßi": our own pixel Maßkrug with a face and foam hair (SVG rects). Cheering = open mouth, raised arms, shake. */
const rows = (cheer: boolean): string[] => [
  '....wwwwWww.....',
  '..wwWwwwwwWww...',
  '..wWwwwwwwwwW...',
  '..oooooooooo....',
  '..oGGGGGGGGo....',
  '..oGGeGGeGGoooo.',
  '..oGGeGGeGGo..o.',
  '..oGrGGGGrGo..o.',
  cheer ? '..oGGmmmmGGo..o.' : '..oGGGGGGGGo..o.',
  cheer ? '..oGGmMMmGGoooo.' : '..oGGmmmmGGoooo.',
  cheer ? '..oGGGmmGGGo...' : '..oGGGGGGGGo...',
  '..oGGGGGGGGo....',
  '..oDGGGGGGDo....',
  '..oooooooooo....',
  '...oo....oo.....',
]
const COLORS: Record<string, string> = {
  w: '#fffaf0',
  W: '#ffe9a8',
  o: '#4a2a05',
  G: '#f6b72a',
  D: '#d9941a',
  e: '#2a1500',
  r: '#ff8a7a',
  m: '#6b0f1a',
  M: '#ff6b6b',
}

export function Mascot({ size = 40, cheer = false, className = '' }: { size?: number; cheer?: boolean; className?: string }) {
  const g = rows(cheer)
  return (
    <svg width={size} height={(size * 15) / 16} viewBox="0 0 16 15" shapeRendering="crispEdges" aria-hidden className={`${cheer ? 'bz-mascot-cheer' : 'bz-mascot-idle'} ${className}`}>
      {g.flatMap((r, y) => [...r].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[c]} />)))}
    </svg>
  )
}
