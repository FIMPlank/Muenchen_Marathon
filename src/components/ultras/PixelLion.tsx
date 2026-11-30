/** our own pixel lion head (SVG rects, no club crest). Roars = mouth open + shake. */
const rows = (open: boolean): string[] => [
  '....bbbbbbbb....',
  '..bbBBBBBBBBbb..',
  '.bBBBBBBBBBBBBb.',
  '.bBBBFFFFFFBBBb.',
  'bBBBeFFFFFFeBBBb',
  'bBBFFeFFFFeFFBBb',
  'bBBFFFFFFFFFFBBb',
  'bBBFFFFnnFFFFBBb',
  open ? 'bBBBFMWMMWMFBBBb' : 'bBBBFFmmmmFFBBBb',
  open ? '.bBBFMMTTMMFBBb.' : '.bBBFFFmmFFFBBb.',
  open ? '.bBBBFMMMMFBBBb.' : '.bBBBFFFFFFBBBb.',
  '..bBBBBBBBBBBb..',
  '...bbBBBBBBbb...',
  '....bbbbbbbb....',
]
const COLORS: Record<string, string> = {
  B: '#5aa0e6',
  b: '#1d5fb0',
  F: '#fff0c4',
  e: '#0a1f3d',
  n: '#0a1f3d',
  m: '#0a1f3d',
  M: '#2a0710',
  W: '#ffffff',
  T: '#ff6b6b',
}

export function PixelLion({ size = 40, roaring = false, className = '' }: { size?: number; roaring?: boolean; className?: string }) {
  const g = rows(roaring)
  return (
    <svg
      width={size}
      height={(size * 14) / 16}
      viewBox="0 0 16 14"
      shapeRendering="crispEdges"
      aria-hidden
      className={`${roaring ? 'lw-lion-roar' : 'lw-lion-idle'} ${className}`}
    >
      {g.flatMap((r, y) => [...r].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[c]} />)))}
    </svg>
  )
}
