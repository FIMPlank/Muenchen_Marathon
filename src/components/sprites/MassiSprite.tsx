/**
 * "Maßi" — our own pixel-art Maßkrug mascot (48×48 grid, drawn in code).
 * Glass mug with handle-arm, three-tone lager, foam "hair", face on the glass.
 * Layers (back → front): handle/arm, glass body + beer, bubbles, face, glass
 * highlights, foam crown, splash drops, "PROST" text.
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

export type MassiMood = 'idle' | 'cheer' | 'empty'

const N = 48

export const MASSI_PALETTE: Palette = {
  o: '#3f200a', // outline / eyes / mouth (dark brown)
  a: '#ffd95e', // lager light
  b: '#f3a51d', // lager mid
  c: '#c1700f', // lager dark
  W: '#ffffff', // foam highlight / glass glint / eye glint
  f: '#fff1cc', // foam cream
  F: '#e9ce92', // foam shade
  g: '#a9d9e8', // glass wall
  i: '#d9f1f7', // empty glass interior
  r: '#ff8d8d', // rosy cheeks / tongue
}

const CX = 19 // mug body mirror axis (continuous x)
const mx = (x: number) => 2 * CX - 1 - x // mirror pixel column

/* ---------- glass body + beer ---------- */
const inRR = (px: number, py: number, x0: number, y0: number, x1: number, y1: number, rt: number, rb: number) => {
  if (px < x0 || px > x1 || py < y0 || py > y1) return false
  const corner = (cx: number, cy: number, r: number) => Math.hypot(px - cx, py - cy) <= r
  if (py < y0 + rt) {
    if (px < x0 + rt) return corner(x0 + rt, y0 + rt, rt)
    if (px > x1 - rt) return corner(x1 - rt, y0 + rt, rt)
  }
  if (py > y1 - rb) {
    if (px < x0 + rb) return corner(x0 + rb, y1 - rb, rb)
    if (px > x1 - rb) return corner(x1 - rb, y1 - rb, rb)
  }
  return true
}

function bodyFrame(beerTop: number): Frame {
  const g = new Grid(N, N)
  g.fill((px, py) => inRR(px, py, 7, 15, 31, 45, 2.5, 4.5), 'g')
  g.fill(
    (px, py) => inRR(px, py, 9, 17, 29, 41, 1.5, 3),
    (px, py, x, y) => {
      if (py < beerTop) return 'i'
      const depth = (py - beerTop) / (41 - beerTop)
      let tone = depth < 0.3 ? 'a' : depth < 0.66 ? 'b' : 'c'
      // checker dither at band edges for a soft 3-step gradient
      if (Math.abs(depth - 0.3) < 0.045 && (x + y) % 2 === 0) tone = 'b'
      if (Math.abs(depth - 0.66) < 0.045 && (x + y) % 2 === 0) tone = 'c'
      // right edge in shade, left edge lit
      if (px > 27.5 && tone === 'a') tone = 'b'
      else if (px > 27.5 && tone === 'b') tone = 'c'
      if (px < 10.5 && tone === 'c') tone = 'b'
      return tone
    },
  )
  // thick glass base
  g.rect(9, 42, 21, 1, 'i')
  g.outline('o')
  return g.rows()
}

function glassFront(): Frame {
  const g = new Grid(N, N)
  for (let y = 19; y <= 25; y++) g.set(8, y, 'W')
  for (let y = 28; y <= 29; y++) g.set(8, y, 'W')
  for (let y = 19; y <= 23; y++) g.set(10, y, 'W')
  g.set(10, 26, 'W')
  g.set(29, 19, 'W'); g.set(29, 20, 'W')
  g.rect(10, 43, 4, 1, 'W'); g.rect(16, 43, 2, 1, 'W')
  return g.rows()
}

/* ---------- handle / raised arm ---------- */
function handleFrame(): Frame {
  const g = new Grid(N, N)
  g.fill(
    (px, py) => {
      const e = ((px - 31) / 10.2) ** 2 + ((py - 30.5) / 10) ** 2
      const h = ((px - 31) / 5.2) ** 2 + ((py - 30.5) / 5.8) ** 2
      return px >= 29 && e <= 1 && h >= 1
    },
    (px, py) => (py < 24 && px < 38 ? 'i' : py > 35.5 ? 'g' : 'g'),
  )
  g.outline('o')
  g.set(38, 28, 'W'); g.set(38, 29, 'W')
  return g.rows()
}
function armFrame(): Frame {
  const g = new Grid(N, N)
  // bent arm: shoulder on the mug wall -> elbow out right -> raised fist
  const seg = (x0: number, y0: number, x1: number, y1: number, r: number) =>
    g.fill(
      (px, py) => {
        const vx = x1 - x0
        const vy = y1 - y0
        const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / (vx * vx + vy * vy)))
        return Math.hypot(px - (x0 + vx * t), py - (y0 + vy * t)) <= r
      },
      'g',
    )
  seg(29, 29.5, 36.5, 27, 2.6)
  seg(36.5, 27, 39.5, 14, 2.6)
  g.ellipse(39.8, 10.4, 4.6, 4.4, 'g')
  g.outline('o')
  // fist details: highlight + finger lines
  g.stamp(['ii', 'i.'], 37, 7)
  g.set(38, 26, 'i'); g.set(37, 20, 'i'); g.set(37, 21, 'i')
  return g.rows()
}

/* ---------- foam crown ---------- */
const FOAM_PUFFS: [number, number, number][] = [
  [8.6, 18, 3.3],
  [30.2, 18, 3.4],
  [11.5, 14, 5.2],
  [27.5, 14, 5.2],
  [19.5, 11.6, 5.9],
  [14, 17.2, 4.4],
  [25, 17.4, 4.4],
  [19.5, 17.6, 4.2],
]
function foamFrame(): Frame {
  const g = new Grid(N, N)
  for (const [cx, cy, r] of FOAM_PUFFS) {
    const t = new Grid(N, N)
    t.ellipse(cx, cy, r, r * 0.95, (px, py) => {
      const v = (-(px - cx) * 0.45 - (py - cy) * 0.85) / r
      return v > 0.22 ? 'W' : v < -0.52 ? 'F' : 'f'
    })
    t.outline('F')
    g.stamp(t.rows())
  }
  g.outline('o')
  return g.rows()
}
function foamEmpty(): Frame {
  const g = new Grid(N, N)
  for (const [cx, cy, r] of [[12, 33, 2.6], [17, 33.4, 2.2], [26, 33.2, 2.6]] as [number, number, number][]) {
    g.ellipse(cx, cy, r, 1.6, 'f')
    g.set(Math.round(cx - 1), Math.round(cy - 1), 'W')
  }
  g.rect(10, 34, 19, 1, 'F')
  return g.rows()
}

/* ---------- faces ---------- */
function faceFrame(kind: 'open' | 'blink' | 'cheer' | 'sad'): Frame {
  const g = new Grid(N, N)
  const ex = 12 // left eye column; mirrored onto the right half below
  if (kind === 'open') {
    g.stamp(['ooo', 'oWo', 'ooo', 'ooo'], ex, 24)
    g.set(16, 30, 'o'); g.set(17, 31, 'o'); g.set(18, 31, 'o')
  } else if (kind === 'blink') {
    g.stamp(['ooo'], ex, 27)
    g.set(16, 30, 'o'); g.set(17, 31, 'o'); g.set(18, 31, 'o')
  } else if (kind === 'cheer') {
    g.stamp(['.o.', 'o.o'], ex, 25) // happy ^ eyes
    // wide open laughing mouth (left half)
    g.rect(15, 30, 4, 1, 'o')
    g.set(14, 30, 'o'); g.set(15, 31, 'o')
    g.rect(16, 31, 3, 1, 'o'); g.rect(16, 32, 3, 1, 'r'); g.rect(16, 33, 3, 1, 'o')
    g.set(15, 32, 'o')
  } else {
    g.stamp(['ooo', 'oWo', 'ooo', '.o.'], ex, 25)
    g.stamp(['..o', '.o.', 'o..'], 11, 22) // sad brows (inner ends raised)
    g.set(16, 32, 'o'); g.set(17, 31, 'o'); g.set(18, 31, 'o')
    g.set(13, 29, 'a'); g.set(13, 30, 'a') // tear
  }
  // cheeks
  g.rect(10, kind === 'sad' ? 30 : 29, 3, kind === 'sad' ? 1 : 2, 'r')
  // mirror the left half about the mug axis
  for (let y = 0; y < N; y++)
    for (let x = 0; x < CX; x++) if (g.cells[y][x] !== '.') g.set(mx(x), y, g.cells[y][x])
  return g.rows()
}

/* ---------- PROST text ---------- */
const FONT: Record<string, Frame> = {
  P: ['ooo', 'o.o', 'ooo', 'o..', 'o..'],
  R: ['oo.', 'o.o', 'oo.', 'o.o', 'o.o'],
  O: ['ooo', 'o.o', 'o.o', 'o.o', 'ooo'],
  S: ['.oo', 'o..', '.o.', '..o', 'oo.'],
  T: ['ooo', '.o.', '.o.', '.o.', '.o.'],
  '!': ['o', 'o', 'o', '.', 'o'],
}
function prostFrame(): Frame {
  const g = new Grid(N, N)
  let x = 1
  for (const ch of 'PROST!') {
    const f = FONT[ch]
    g.stamp(f.map((r) => r.replaceAll('o', 'k')), x + 1, 1)
    g.stamp(f.map((r) => r.replaceAll('o', 'W')), x, 0)
    x += f[0].length + 1
  }
  return g.rows()
}

interface Frames {
  body: Frame
  bodyEmpty: Frame
  front: Frame
  handle: Frame
  arm: Frame
  foam: Frame
  foamEmpty: Frame
  face: Record<'open' | 'blink' | 'cheer' | 'sad', Frame>
  prost: Frame
}
let cache: Frames | null = null
function frames(): Frames {
  if (cache) return cache
  cache = {
    body: bodyFrame(17),
    bodyEmpty: bodyFrame(35),
    front: glassFront(),
    handle: handleFrame(),
    arm: armFrame(),
    foam: foamFrame(),
    foamEmpty: foamEmpty(),
    face: { open: faceFrame('open'), blink: faceFrame('blink'), cheer: faceFrame('cheer'), sad: faceFrame('sad') },
    prost: prostFrame(),
  }
  return cache
}

const BUBBLES: { x: number; y: number; d: number; s: number }[] = [
  { x: 11, y: 38, d: 0, s: 3.4 },
  { x: 14, y: 36, d: 1.3, s: 4.1 },
  { x: 24, y: 39, d: 0.7, s: 3.8 },
  { x: 27, y: 35, d: 2.1, s: 3.2 },
  { x: 19, y: 40, d: 2.6, s: 4.4 },
  { x: 22, y: 37, d: 1.8, s: 3.6 },
]
const DROPS: { x: number; y: number; dx: number; dy: number; d: number; big?: boolean }[] = [
  { x: 10, y: 8, dx: -6, dy: -5, d: 0 },
  { x: 14, y: 5, dx: -3, dy: -8, d: 0.15, big: true },
  { x: 20, y: 3, dx: 0, dy: -9, d: 0.3 },
  { x: 25, y: 5, dx: 4, dy: -7, d: 0.1, big: true },
  { x: 29, y: 8, dx: 7, dy: -4, d: 0.4 },
  { x: 17, y: 4, dx: -2, dy: -6, d: 0.55 },
]

const CSS = `
.massi-svg .massi-body { transform-origin: 19px 45px; }
.massi-svg .massi-foam { transform-origin: 19px 16px; }
.massi-svg .massi-arm { transform-origin: 30px 30px; }
.massi-svg .massi-cheer-only, .massi-svg .massi-handle-ring { display: none; }
.massi-idle .massi-handle-ring, .massi-empty .massi-handle-ring { display: inline; }
.massi-cheer .massi-cheer-only { display: inline; }
.massi-svg .massi-bub { fill: #fff1cc; }
.massi-anim.massi-idle .massi-body { animation: massiBreath 3s ease-in-out infinite; }
.massi-anim.massi-idle .massi-foam { animation: massiWobble 2.2s steps(1, end) infinite; }
.massi-anim .massi-bub { animation: massiRise var(--s, 3.6s) linear infinite; animation-delay: var(--d, 0s); }
.massi-anim.massi-cheer .massi-body { animation: massiTilt .9s ease-in-out infinite alternate; }
.massi-anim.massi-cheer .massi-foam { animation: massiFoamCheer .3s steps(1, end) infinite; }
.massi-anim.massi-cheer .massi-arm { animation: massiArm .45s steps(1, end) infinite alternate; }
.massi-anim.massi-cheer .massi-drop { animation: massiDrop .9s ease-out infinite; animation-delay: var(--d, 0s); }
.massi-anim.massi-cheer .massi-prost { animation: massiProst .6s steps(1, end) infinite; }
.massi-anim.massi-empty .massi-body { animation: massiSad 4s ease-in-out infinite; }
.massi-svg .massi-drop { opacity: 0; }
.massi-cheer:not(.massi-anim) .massi-drop { opacity: 1; }
@keyframes massiBreath { 0%,100% { transform: scale(1,1) } 50% { transform: scale(1,1.02) } }
@keyframes massiWobble { 0% { transform: translate(0,0) } 25% { transform: translate(1px,-1px) } 50% { transform: translate(0,0) } 75% { transform: translate(-1px,-1px) } }
@keyframes massiRise { 0% { transform: translateY(0); opacity: 0 } 12% { opacity: 1 } 85% { opacity: 1 } 100% { transform: translateY(-21px); opacity: 0 } }
@keyframes massiTilt { 0% { transform: rotate(-5deg) translateY(0) } 100% { transform: rotate(6deg) translateY(-2px) } }
@keyframes massiFoamCheer { 0% { transform: translate(0,0) } 50% { transform: translate(1px,-1px) } }
@keyframes massiArm { 0% { transform: rotate(0) } 100% { transform: rotate(-9deg) } }
@keyframes massiDrop { 0% { transform: translate(0,0); opacity: 1 } 70% { opacity: 1 } 100% { transform: translate(var(--dx), var(--dy)); opacity: 0 } }
@keyframes massiProst { 0% { opacity: 1 } 50% { opacity: .55 } }
@keyframes massiSad { 0%,100% { transform: rotate(0) } 50% { transform: rotate(-2deg) } }
`

export function MassiSprite({
  mood = 'idle',
  size = 128,
  className,
}: {
  mood?: MassiMood
  size?: number
  className?: string
}) {
  const reduced = usePrefersReducedMotion()
  useInjectStyle('massi-sprite-css', CSS)
  const F = useMemo(frames, [])
  const blink = useBlink(mood === 'idle' && !reduced)
  const face = mood === 'cheer' ? F.face.cheer : mood === 'empty' ? F.face.sad : blink ? F.face.blink : F.face.open
  const cls = ['massi-svg', `massi-${mood}`, reduced ? '' : 'massi-anim', className].filter(Boolean).join(' ')
  const P = MASSI_PALETTE
  return (
    <PixelSvg w={N} h={N} size={size} className={cls} title="Maßi">
      <defs>
        <clipPath id="massi-beer-clip">
          <rect x="9" y="17" width="21" height="24" />
        </clipPath>
      </defs>
      <g className="massi-body">
        <g className="massi-handle-ring">
          <PixelLayer frame={F.handle} palette={P} />
        </g>
        <g className="massi-cheer-only massi-arm">
          <PixelLayer frame={F.arm} palette={P} />
        </g>
        <PixelLayer frame={mood === 'empty' ? F.bodyEmpty : F.body} palette={P} />
        {mood !== 'empty' && (
          <g clipPath="url(#massi-beer-clip)">
            {BUBBLES.map((b, i) => (
              <rect
                key={i}
                className="massi-bub"
                x={b.x}
                y={reduced ? b.y - (i % 3) * 6 : b.y}
                width={i % 2 ? 1 : 2}
                height={i % 2 ? 1 : 2}
                style={{ ['--d' as string]: `${b.d}s`, ['--s' as string]: `${b.s}s` }}
              />
            ))}
          </g>
        )}
        <PixelLayer frame={face} palette={P} />
        <PixelLayer frame={F.front} palette={P} />
        <PixelLayer frame={mood === 'empty' ? F.foamEmpty : F.foam} palette={P} className="massi-foam" />
        <g className="massi-cheer-only">
          {DROPS.map((d, i) => (
            <rect
              key={i}
              className="massi-drop"
              x={d.x}
              y={d.y}
              width={d.big ? 2 : 1}
              height={d.big ? 2 : 1}
              fill="#ffffff"
              style={{ ['--dx' as string]: `${d.dx}px`, ['--dy' as string]: `${d.dy}px`, ['--d' as string]: `${d.d}s` }}
            />
          ))}
        </g>
        <g className="massi-cheer-only massi-prost">
          <PixelLayer frame={F.prost} palette={{ ...P, k: '#3f200a' }} />
        </g>
      </g>
    </PixelSvg>
  )
}

export default MassiSprite
