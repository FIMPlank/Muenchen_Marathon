/**
 * "Löwe" — our own stylised pixel-art lion mascot (48×48 grid, drawn in code).
 * Light "Sechzger" blue mane, cream face, blue/white striped scarf.
 * Layers (back → front): arms, maneOuter, maneInner, mouth interior, head, jaw,
 * eyes, scarf, banner + fists (celebrate), sound lines (roar).
 */
import { useMemo } from 'react'
import {
  Grid,
  PixelLayer,
  PixelSvg,
  useBlink,
  useInjectStyle,
  usePrefersReducedMotion,
  type Frame,
  type Palette,
} from './pixel'

export type LionMood = 'idle' | 'roar' | 'celebrate'

const N = 48

export const LION_PALETTE: Palette = {
  o: '#0c1a46', // outline / brows (deep navy)
  d: '#2365bd', // mane shadow
  m: '#58a6ec', // mane mid  ("Sechzger" light blue)
  l: '#a9dcfc', // mane light
  W: '#ffffff', // highlights / muzzle / scarf white
  c: '#f8d9a0', // warm cream face
  C: '#d9a064', // face shade / whisker dots
  p: '#ff7a9c', // nose, tongue, ears
  e: '#5cc6ff', // sky-blue eyes
  r: '#69122c', // mouth interior
}

const tri = (v: number) => Math.abs(v - Math.floor(v) - 0.5) * 2

/* ---------- mane: stacked rings of pointed tufts ---------- */
interface Ring {
  base: number
  amp: number
  n: number
  phase: number
  cy: number
  fill: [string, string, string] // light (top/centre), base, dark (strand groove)
  rim: string
}
function drawRing(g: Grid, r: Ring) {
  const cx = 24
  const tmp = new Grid(N, N)
  const R = (dx: number, dy: number) => {
    const th = Math.atan2(dy, Math.abs(dx))
    return r.base + r.amp * tri((th * r.n) / Math.PI + r.phase)
  }
  tmp.fill(
    (px, py) => Math.hypot(px - cx, py - r.cy) <= R(px - cx, py - r.cy),
    (px, py) => {
      const dx = px - cx
      const dy = py - r.cy
      const rr = R(dx, dy)
      const f = Math.hypot(dx, dy) / rr
      const th = Math.atan2(dy, Math.abs(dx))
      const t = tri((th * r.n) / Math.PI + r.phase) // 1 at tuft tip axis, 0 in valleys
      // each tuft: lit core along its axis, shadow along the valley edges
      if (t < 0.34 && f > 0.62) return r.fill[2]
      if (t > 0.62 && f < 0.93) return dy < 0 ? r.fill[0] : r.fill[1]
      return r.fill[1]
    },
  )
  tmp.outline(r.rim)
  g.stamp(tmp.rows())
}
function maneOuterFrame(): Frame {
  const g = new Grid(N, N)
  drawRing(g, { base: 17.4, amp: 5, n: 5, phase: 0.5, cy: 23, fill: ['d', 'd', 'o'], rim: 'o' })
  drawRing(g, { base: 13.6, amp: 3.6, n: 6, phase: 0, cy: 24.5, fill: ['l', 'm', 'd'], rim: 'd' })
  return g.rows()
}
function maneInnerFrame(): Frame {
  const g = new Grid(N, N)
  drawRing(g, { base: 11.6, amp: 2.8, n: 7, phase: 0.5, cy: 25, fill: ['W', 'l', 'm'], rim: 'm' })
  return g.rows()
}

/* ---------- head ---------- */
const JAW_ROWS: [number, number][] = [[18, 29], [18, 29], [18, 29], [19, 28], [20, 27]]

const NOSE: Frame = [
  '.oooo.',
  'opppWo',
  '.oppo.',
  '..oo..',
]

function headFrame(): Frame {
  const g = new Grid(N, N)
  // ears (tucked into the mane)
  for (const ex of [13.2, 34.8]) {
    g.ellipse(ex, 14.6, 3.1, 2.9, 'c')
    g.ellipse(ex, 15.2, 1.2, 1.1, 'p')
  }
  g.outline('o')
  // face
  const fcx = 24
  const fcy = 26
  const rx = 10.8
  const ry = 9.8
  g.ellipse(fcx, fcy, rx, ry, (px, py) => {
    const dx = (px - fcx) / rx
    const dy = (py - fcy) / ry
    const d = Math.hypot(dx, dy)
    if (d > 0.8 && dy > -0.1) return 'C'
    if (d > 0.92) return 'C'
    return 'c'
  })
  g.outline('o')
  // forehead glints
  for (const [x, y] of [[21, 17], [22, 17], [25, 17], [26, 17], [20, 18]] as [number, number][]) g.set(x, y, 'W')
  // muzzle puffs
  g.ellipse(20.6, 29.8, 4.9, 4.4, 'W')
  g.ellipse(27.4, 29.8, 4.9, 4.4, 'W')
  g.ellipse(24, 27.2, 3.2, 3.2, 'W')
  for (let x = 14; x < 34; x++) if (g.get(x, 34) === 'W') g.set(x, 34, 'c')
  // whisker dots (3 each side)
  for (const [x, y] of [[17, 29], [19, 28], [17, 31]] as [number, number][]) {
    g.set(x, y, 'C')
    g.set(47 - x, y, 'C')
  }
  // nose
  g.stamp(NOSE, 21, 25)
  // upper lip line with curled ends
  for (let x = 17; x <= 30; x++) g.set(x, 30, 'o')
  g.set(16, 29, 'o'); g.set(31, 29, 'o')
  g.set(23, 29, 'o'); g.set(24, 29, 'o')
  // jaw window
  JAW_ROWS.forEach(([a, b], i) => g.clear(a, 31 + i, b - a + 1, 1))
  // fangs (visible only when the jaw drops)
  g.stamp(['WW', 'W.'], 19, 31)
  g.stamp(['WW', '.W'], 27, 31)
  return g.rows()
}

function mouthInside(): Frame {
  const g = new Grid(N, N)
  JAW_ROWS.forEach(([a, b], i) => {
    g.rect(a, 31 + i, b - a + 1, 1, 'r')
    g.set(a, 31 + i, 'o')
    g.set(b, 31 + i, 'o')
  })
  g.rect(21, 33, 6, 2, 'p') // tongue
  return g.rows()
}

function jawFrame(): Frame {
  const g = new Grid(N, N)
  JAW_ROWS.forEach(([a, b], i) => {
    const y = 31 + i
    g.rect(a, y, b - a + 1, 1, i >= 4 ? 'c' : 'W')
  })
  g.rect(19, 34, 10, 1, 'c')
  // chin outline (only below the face line so it never shows when closed)
  g.set(19, 35, 'o'); g.set(28, 35, 'o')
  for (let x = 20; x <= 27; x++) g.set(x, 36, 'o')
  return g.rows()
}

/* ---------- eyes ---------- */
function eyesFrame(kind: 'open' | 'blink' | 'roar' | 'happy'): Frame {
  const g = new Grid(N, N)
  const L = (frame: Frame, x: number, y: number) => g.stamp(frame, x, y)
  let eye: Frame
  let brow: Frame
  if (kind === 'open') {
    eye = ['.ooo.', 'oeWeo', 'oeoeo', 'oeeeo', '.ooo.']
    brow = ['..oooo', 'ooo...']
  } else if (kind === 'blink') {
    eye = ['.....', '.....', '.....', 'ooooo', '.....']
    brow = ['..oooo', 'ooo...']
  } else if (kind === 'roar') {
    eye = ['ooooo', 'oWeoe', '.oeeo', '..oo.']
    brow = ['....oo', '..oo..', 'oo....']
  } else {
    eye = ['..o..', '.o.o.', 'o...o', '.....', '.....']
    brow = ['.ooo', 'o...']
  }
  const ex = 16
  const ey = kind === 'roar' ? 20 : 19
  L(eye, ex, ey)
  const by = kind === 'roar' ? 16 : kind === 'happy' ? 14 : 16
  L(brow, kind === 'roar' ? 15 : 15, by)
  // mirror to the right eye / brow
  for (let y = 0; y < N; y++) for (let x = 0; x < 24; x++) if (g.cells[y][x] !== '.') g.cells[y][47 - x] = g.cells[y][x]
  return g.rows()
}

/* ---------- scarf ---------- */
function stripe(x: number, y: number) {
  return (((x + y) / 3) | 0) % 2 === 0 ? 'm' : 'W'
}
function scarfFrame(): Frame {
  const g = new Grid(N, N)
  // wrap around the neck
  g.ellipse(24, 41.4, 17.5, 4.6, (_px, py, x, y) => {
    const base = stripe(x, y)
    return py > 44 ? (base === 'm' ? 'd' : 'l') : base
  })
  // hanging tail on the right
  g.fill(
    (px, py) => px >= 28 && px <= 37 && py >= 41 && py <= 47.5,
    (_px, py, x, y) => {
      const base = stripe(x, y)
      return py > 45.2 ? (base === 'm' ? 'd' : 'l') : base
    },
  )
  g.outline('o')
  // fringe
  for (const x of [29, 31, 33, 35]) g.set(x, 47, 'o')
  for (const x of [30, 32, 34, 36]) g.set(x, 47, 'W')
  return g.rows()
}

/* ---------- celebrate extras ---------- */
function bannerFrame(): Frame {
  const g = new Grid(N, N)
  g.fill(
    (px, py) => px >= 3 && px <= 44 && py >= 1 + 2.2 * Math.sin((Math.PI * (px - 3)) / 41) && py <= 4.6 + 2.2 * Math.sin((Math.PI * (px - 3)) / 41),
    (_px, _py, x, y) => ((((x + y) / 3) | 0) % 2 === 0 ? 'm' : 'W'),
  )
  g.outline('o')
  return g.rows()
}
function fistsFrame(): Frame {
  const g = new Grid(N, N)
  for (const fx of [4.6, 43.4]) {
    g.ellipse(fx, 6.6, 3.7, 3.6, (_px, py) => (py > 8.4 ? 'C' : 'c'))
    g.set(Math.round(fx - 0.5), 5, 'C'); g.set(Math.round(fx + 0.5), 5, 'C')
  }
  g.outline('o')
  return g.rows()
}
function armsFrame(): Frame {
  const g = new Grid(N, N)
  g.rect(3, 9, 3, 22, 'c'); g.rect(42, 9, 3, 22, 'c')
  g.rect(3, 9, 1, 22, 'C'); g.rect(44, 9, 1, 22, 'C')
  g.outline('o')
  return g.rows()
}
function linesFrame(phase: 0 | 1): Frame {
  const g = new Grid(N, N)
  const o = phase
  g.line(1 - o, 22, 2, 24, 'W')
  g.line(0, 29, 2, 29, 'W'); g.set(0 + o, 31, 'W'); g.line(0, 31, 1 + o, 31, 'l')
  g.line(1 - o, 36, 2, 34, 'W')
  g.mirror()
  return g.rows()
}

interface Frames {
  maneOuter: Frame
  maneInner: Frame
  inside: Frame
  head: Frame
  jaw: Frame
  eyes: Record<'open' | 'blink' | 'roar' | 'happy', Frame>
  scarf: Frame
  banner: Frame
  fists: Frame
  arms: Frame
  linesA: Frame
  linesB: Frame
}
let cache: Frames | null = null
function frames(): Frames {
  if (cache) return cache
  cache = {
    maneOuter: maneOuterFrame(),
    maneInner: maneInnerFrame(),
    inside: mouthInside(),
    head: headFrame(),
    jaw: jawFrame(),
    eyes: { open: eyesFrame('open'), blink: eyesFrame('blink'), roar: eyesFrame('roar'), happy: eyesFrame('happy') },
    scarf: scarfFrame(),
    banner: bannerFrame(),
    fists: fistsFrame(),
    arms: armsFrame(),
    linesA: linesFrame(0),
    linesB: linesFrame(1),
  }
  return cache
}

const CSS = `
.lion-svg .lion-l { transition: transform .14s steps(3); }
.lion-svg .lion-body { transform-origin: 24px 44px; }
.lion-svg .lion-maneOuter { transform-origin: 24px 23.5px; }
.lion-svg .lion-maneInner { transform-origin: 24px 25px; }
.lion-svg .lion-fx, .lion-svg .lion-celeb { display: none; }
.lion-roar .lion-fx.lion-linesA, .lion-roar .lion-fx.lion-linesB { display: inline; }
.lion-celebrate .lion-celeb { display: inline; }
.lion-anim.lion-idle .lion-body { animation: lionBreath 3.4s ease-in-out infinite; }
.lion-anim.lion-idle .lion-maneOuter { animation: lionSwayA 3.6s steps(1, end) infinite; }
.lion-anim.lion-idle .lion-maneInner { animation: lionSwayB 4.4s steps(1, end) infinite; }
.lion-roar .lion-jaw { transform: translateY(4px); }
.lion-roar .lion-maneOuter { transform: scale(1.07); }
.lion-roar .lion-maneInner { transform: scale(1.04); }
.lion-celebrate .lion-jaw { transform: translateY(2px); }
.lion-anim.lion-roar .lion-body { animation: lionShake .14s steps(1, end) infinite; }
.lion-anim.lion-roar .lion-maneOuter { animation: lionPuff .45s ease-in-out infinite alternate; }
.lion-anim.lion-roar .lion-linesA { animation: lionLineA .24s steps(1, end) infinite; }
.lion-anim.lion-roar .lion-linesB { animation: lionLineB .24s steps(1, end) infinite; }
.lion-roar:not(.lion-anim) .lion-linesB { display: none; }
.lion-anim.lion-celebrate .lion-body { animation: lionJump .72s cubic-bezier(.3,.7,.4,1) infinite; }
.lion-anim.lion-celebrate .lion-pump { animation: lionPump .36s steps(1, end) infinite alternate; }
@keyframes lionBreath { 0%,100% { transform: scale(1) } 50% { transform: scale(1.02) } }
@keyframes lionSwayA { 0% { transform: translate(0,0) } 25% { transform: translate(1px,0) } 50% { transform: translate(0,1px) } 75% { transform: translate(-1px,0) } }
@keyframes lionSwayB { 0% { transform: translate(0,0) } 30% { transform: translate(-1px,0) } 55% { transform: translate(0,-1px) } 80% { transform: translate(1px,0) } }
@keyframes lionShake { 0% { transform: translate(0,0) } 50% { transform: translate(1px,0) } }
@keyframes lionPuff { from { transform: scale(1.05) } to { transform: scale(1.1) } }
@keyframes lionLineA { 0% { opacity: 1 } 50% { opacity: 0 } }
@keyframes lionLineB { 0% { opacity: 0 } 50% { opacity: 1 } }
@keyframes lionJump { 0%,100% { transform: translateY(0) } 40% { transform: translateY(-4px) } }
@keyframes lionPump { 0% { transform: translateY(0) } 100% { transform: translateY(-2px) } }
`

export function LionSprite({
  mood = 'idle',
  size = 128,
  className,
}: {
  mood?: LionMood
  size?: number
  className?: string
}) {
  const reduced = usePrefersReducedMotion()
  useInjectStyle('lion-sprite-css', CSS)
  const F = useMemo(frames, [])
  const blink = useBlink(mood === 'idle' && !reduced)
  const eyes =
    mood === 'roar' ? F.eyes.roar : mood === 'celebrate' ? F.eyes.happy : blink ? F.eyes.blink : F.eyes.open
  const cls = ['lion-svg', `lion-${mood}`, reduced ? '' : 'lion-anim', className].filter(Boolean).join(' ')
  const P = LION_PALETTE
  return (
    <PixelSvg w={N} h={N} size={size} className={cls} title="Löwe">
      <g className="lion-body">
        <g className="lion-celeb lion-pump">
          <PixelLayer frame={F.arms} palette={P} />
        </g>
        <PixelLayer frame={F.maneOuter} palette={P} className="lion-l lion-maneOuter" />
        <PixelLayer frame={F.maneInner} palette={P} className="lion-l lion-maneInner" />
        <PixelLayer frame={F.inside} palette={P} className="lion-l" />
        <PixelLayer frame={F.head} palette={P} className="lion-l" />
        <PixelLayer frame={F.jaw} palette={P} className="lion-l lion-jaw" />
        <PixelLayer frame={eyes} palette={P} className="lion-l" />
        <PixelLayer frame={F.scarf} palette={P} className="lion-l" />
        <g className="lion-celeb lion-pump">
          <PixelLayer frame={F.banner} palette={P} />
          <PixelLayer frame={F.fists} palette={P} />
        </g>
        <PixelLayer frame={F.linesA} palette={P} className="lion-fx lion-linesA" />
        <PixelLayer frame={F.linesB} palette={P} className="lion-fx lion-linesB" />
      </g>
    </PixelSvg>
  )
}

export default LionSprite
