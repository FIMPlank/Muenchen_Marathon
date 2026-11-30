/** Da Nockherberg-Golem (FINAL BOSS) — stone golem in a monk's hood, amber glow, moss, Maßkrug fist. */
import { blob, frameOf, G, pair, part, rubblePile, slab, sprinkle, thick, type BossArt } from './kit'

const palette = {
  o: '#120c1a',
  s: '#c9ccdc', S: '#8e92aa', T: '#575b7a', // stone
  c: '#a8714a', C: '#744529', D: '#42261a', // monk cloth
  r: '#e6c88a', R: '#a8803c', // rope
  m: '#a4de62', M: '#62a63e', N: '#376c2c', // moss
  A: '#ffd84a', B: '#ff9a1f', Z: '#e0540c', w: '#fff6c8', // amber glow
  v: '#0a0612',
  f: '#fff6dc', F: '#d9cdb0', y: '#f2b21e', // foam, beer
  g: '#ffc21a', G: '#b57f00', // gold hoops
  E: '#ff5a2a', p: '#2a0c06', q: '#3a0f18',
}

const SS: [string, string, string] = ['s', 'S', 'T']

export function paulaner(): BossArt {
  const g = G()
  // legs
  part(g, (t) => {
    slab(t, 16, 48, 14, 14, SS)
    slab(t, 34, 48, 14, 14, SS)
    slab(t, 14, 58, 17, 5, SS)
    slab(t, 33, 58, 17, 5, SS)
  })
  g.rect(30, 52, 4, 10, '.')
  // torso (heavy trapezoid) with block seams
  part(g, (t) => {
    t.fill((px, py) => py >= 24 && py < 52 && Math.abs(px - 32) <= 17.5 - (py - 24) * 0.07, (px, py) => (px < 22 && py < 34 ? 's' : px > 44 || py > 46 ? 'T' : 'S'))
  })
  for (const y of [30, 38, 46]) for (let x = 14; x < 50; x++) if (g.get(x, y) === 'S' || g.get(x, y) === 's') g.set(x, y, 'T')
  for (const [x, y] of [[20, 25], [20, 31], [26, 31], [40, 31], [44, 39], [18, 39], [24, 47], [38, 39], [40, 47]] as number[][])
    for (let j = 0; j < 7; j++) if (g.get(x, y + j) !== '.') g.set(x, y + j, 'T')
  // scapular (brown cloth) + rope belt
  part(g, (t) => {
    slab(t, 24, 25, 16, 27, ['c', 'C', 'D'])
  })
  for (let y = 28; y < 51; y += 3) { g.set(30, y, 'D'); g.set(34, y + 1, 'D'); g.set(27, y + 1, 'c') }
  g.rect(14, 43, 36, 3, 'r'); g.rect(14, 45, 36, 1, 'R')
  for (let x = 15; x < 50; x += 3) g.set(x, 43, 'R')
  g.stamp(['.RR.', 'rRRr', 'r..r', 'R..R'], 30, 45)
  // glowing cracks
  const cracks = G()
  cracks.line(18, 33, 20, 38, 'B'); cracks.line(20, 38, 19, 42, 'A')
  cracks.line(44, 32, 42, 37, 'B'); cracks.line(42, 37, 44, 41, 'A'); cracks.line(20, 51, 22, 56, 'B'); cracks.line(40, 50, 38, 55, 'B')
  cracks.line(8, 40, 11, 45, 'B'); cracks.set(11, 46, 'A')
  // shoulders (boulders, mossy)
  part(g, (t) => {
    blob(t, 12, 29, 8, 6.5, SS)
    blob(t, 52, 29, 8, 6.5, SS)
  })
  // left arm hanging, huge fist
  part(g, (t) => {
    thick(t, 11, 34, 8, 48, 5.6, SS)
    blob(t, 8, 52, 6.6, 5.2, SS)
  })
  for (const x of [5, 8, 11]) g.set(x, 51, 'T')
  g.rect(4, 48, 9, 1, 'T')
  // right arm + stone Maßkrug
  part(g, (t) => {
    thick(t, 52, 33, 58, 44, 5, SS)
  })
  part(g, (t) => {
    slab(t, 47, 36, 11, 17, ['s', 'S', 'T'])
    t.rect(58, 39, 3, 2, 'S'); t.rect(60, 39, 2, 9, 'S'); t.rect(58, 46, 3, 2, 'T')
  })
  g.rect(48, 40, 9, 2, 'g'); g.rect(48, 41, 9, 1, 'G'); g.rect(48, 48, 9, 2, 'g'); g.rect(48, 49, 9, 1, 'G')
  part(g, (t) => {
    blob(t, 52.5, 36, 6.5, 3.2, ['f', 'f', 'F'])
    t.stamp(['f..f', 'FffF'], 48, 38)
  })
  g.rect(50, 34, 5, 2, 'y')
  part(g, (t) => {
    blob(t, 60.5, 44, 3.2, 4, SS)
  })
  // hood (monk cowl) around the head
  part(g, (t) => {
    t.fill(
      (px, py) => py >= 0.5 && py < 29 && Math.abs(px - 32) <= 15.5 * Math.pow(Math.min(1, (py + 1) / 13), 0.55) + (py > 22 ? (py - 22) * 0.9 : 0),
      (px, py) => (px < 22 && py < 14 ? 'c' : px > 42 || py > 24 ? 'D' : 'C'),
    )
  })
  for (let y = 4; y < 26; y += 3) { g.set(18 + (y % 5), y, 'D'); g.set(46 - (y % 5), y + 1, 'D') }
  // face cavity: dark with stone brow + jaw
  g.ellipse(32, 17, 9.4, 9, 'v')
  part(g, (t) => {
    t.rect(25, 12, 14, 3, 'S'); t.rect(25, 12, 14, 1, 's'); t.rect(25, 14, 14, 1, 'T')
    t.rect(26, 25, 12, 4, 'S'); t.rect(26, 28, 12, 1, 'T')
  })
  // moss
  for (const [cx, cy, rx, ry] of [[8, 25, 5, 2.4], [56, 24, 5, 2.4], [32, 1.5, 5, 1.6], [22, 62, 6, 1.6], [40, 62, 5, 1.6], [53, 47, 3, 1.2]] as number[][])
    blob(g, cx, cy, rx, ry, ['m', 'M', 'N'])
  sprinkle(g, 's', 'm', 40, 21)
  sprinkle(g, 'S', 'M', 45, 22)

  const eyeOpen = ['.wwww.', 'AAAAAA', '.BBBB.']
  const eyeAng = ['EEwwEE', 'AAAAAA', 'ZBBBBZ']
  const eyeBlink = ['......', '.BBBB.']
  const eyes = (e: string[], x: number, y: number) => frameOf((f) => pair(f, 64, e, x, y))
  const browF = (dy: number, ang: boolean) =>
    frameOf((f) => {
      pair(f, 64, ang ? ['......ST', '..SSSTTT', 'TTTTTT..'] : ['......ST', '..SSSTTT', 'TTTTT...'], 23, 12 + dy)
    })
  const merge = (a: ReturnType<typeof frameOf>, b: ReturnType<typeof frameOf>) => a.map((r, y) => [...r].map((c, x) => (b[y][x] !== '.' ? b[y][x] : c)).join(''))
  const mouthA = frameOf((f) => f.stamp(['qqqqqqqq', 'qBBBBBBq'], 28, 26))
  const mouthB = frameOf((f) => f.stamp(['qqqqqqqq', 'qABAABAq', 'qqqqqqqq'], 28, 25))
  const mouthAng = frameOf((f) => f.stamp(['qqqqqqqqqq', 'qAZAZAZAZq', 'qZAZAZAZAq', '.qqqqqqqq.'], 27, 25))

  return {
    palette,
    flush: ['A', 'B'],
    faceCls: 'bb-breath',
    back: [{ frame: g.rows() }, { frame: cracks.rows(), cls: 'bb-breath bb-pulse' }],
    front: [],
    eyes: {
      open: merge(eyes(eyeOpen, 24, 17), browF(0, false)),
      blink: merge(eyes(eyeBlink, 24, 18), browF(0, false)),
      angry: merge(eyes(eyeAng, 24, 16), browF(1, true)),
    },
    mouth: { a: mouthA, b: mouthB, angry: mouthAng },
    steam: [[16, 22], [48, 22]],
    rubble: rubblePile(['s', 'S', 'T'], (r) => {
      r.stamp(['..mmm.', '.mMMMm', 'MNNNMN'], 18, 53)
      r.stamp(['..ff.', '.fFFf', 'ggggg', 'yyyyy', 'GGGGG'], 40, 49)
      r.stamp(['cccc', 'CCCC'], 30, 54); r.set(25, 53, 'B'); r.set(36, 51, 'A'); r.set(28, 51, 'A')
    }, 5),
  }
}
