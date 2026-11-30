/** Resi, die dreiköpfige Hofbräu-Hydra — three scowling heads, Dirndl, armfuls of Maßkrüge. */
import { blob, frameOf, G, part, rubblePile, slab, sprinkle, thick, type BossArt } from './kit'
import type { Grid } from '../../sprites/pixel'

const palette = {
  o: '#17121f',
  s: '#92e070', S: '#4fae52', t: '#2a7448', // scales
  c: '#f7efb4', C: '#cdbf6c', // snout / horn
  R: '#f0566e', P: '#c0264a', Q: '#74112e', // bodice
  h: '#fffaf0', H: '#8fb0ee', // blouse + apron (blue-white check)
  B: '#5d8ff0', U: '#3454b8', V: '#1f2f78', // skirt
  k: '#ffe27a', K: '#f2b21e', L: '#c4780c', // beer
  w: '#fff6dc', W: '#d6c9ae', // foam
  g: '#d8ecff', // glass
  a: '#ffe27a', b: '#e8b040', d: '#a8741c', // blonde
  m: '#a8714a', n: '#6c4126', M: '#3c2212', // brown hair
  x: '#ff9a62', X: '#d8501e', y: '#8c2c10', // red hair
  e: '#ffe84a', E: '#ff6a3a', p: '#12081a', r: '#3a0c1c', T: '#ffffff', N: '#2a1a28',
  f: '#ff6fa0', F: '#fff6dc',
}

function mug(g: Grid, x: number, y: number) {
  part(g, (t) => {
    slab(t, x, y + 1, 6, 8, ['k', 'K', 'L'])
    t.rect(x + 1, y + 3, 1, 5, 'g')
    t.rect(x + 6, y + 3, 2, 5, 'g')
    t.rect(x + 7, y + 4, 1, 3, '.')
    t.rect(x, y, 6, 2, 'w'); t.set(x + 1, y - 1, 'w'); t.set(x + 4, y - 1, 'w'); t.set(x + 5, y, 'W'); t.set(x, y + 1, 'W')
  })
}

/** a green hydra head (variant sets hair) */
function head(g: Grid, cx: number, cy: number, big: boolean, hair: 'L' | 'C' | 'R') {
  const hx = cx
  const hy = cy
  const rx = big ? 10 : 8.4
  const ry = big ? 9 : 7.4
  const I = Math.round
  // horns
  part(g, (t) => {
    t.stamp(['.c', 'cC', 'c.'], I(cx - rx - 1), I(cy - ry + 1))
    t.stamp(['c.', 'Cc', '.c'], I(cx + rx - 1), I(cy - ry + 1))
  })
  // braid for the left head (behind)
  if (hair === 'L')
    part(g, (t) => {
      thick(t, cx - rx + 0.5, cy - 2, cx - rx - 2, cy + 8, 1.7, ['m', 'n', 'M'])
      t.rect(I(cx - rx - 3), cy + 8, 3, 2, 'f')
    })
  part(g, (t) => {
    blob(t, cx, cy, rx, ry, ['s', 'S', 't'], -0.05)
  })
  blob(g, cx, cy + ry * 0.45, rx * 0.62, ry * 0.45, ['c', 'c', 'C'])
  g.set(hx - 1, I(hy + ry * 0.2), 'N'); g.set(hx + 1, I(hy + ry * 0.2), 'N')
  // hair
  const col = hair === 'L' ? (['m', 'n', 'M'] as const) : hair === 'C' ? (['a', 'b', 'd'] as const) : (['x', 'X', 'y'] as const)
  part(g, (t) => {
    t.fill((px, py) => ((px - cx) / (rx + 0.3)) ** 2 + ((py - cy) / (ry + 0.3)) ** 2 <= 1 && py < cy - ry * 0.42 + Math.abs(px - cx) * 0.25, (px, py) => (py < cy - ry * 0.8 ? col[0] : px > cx + 3 ? col[2] : col[1]))
  })
  if (hair === 'C') {
    // Gretchenfrisur: braided crown + bun
    part(g, (t) => {
      blob(t, cx, cy - ry - 1.5, 3.6, 2.8, col as unknown as [string, string, string])
    })
    for (let x = cx - 6; x < cx + 6; x += 2) g.set(x, I(cy - ry * 0.6), 'd')
  }
  if (hair === 'R') {
    part(g, (t) => {
      blob(t, cx + 5, cy - ry + 1.5, 2.4, 2.4, ['f', 'f', 'P'])
    })
    g.set(I(cx + 5), I(cy - ry + 1), 'e')
    g.rect(cx - 7, I(cy - ry * 0.45), 14, 1, 'B')
  }
}

export function hofbraeu(): BossArt {
  const g = G()
  // necks (behind body)
  part(g, (t) => {
    thick(t, 23, 38, 16, 26, 3.1, ['s', 'S', 't'])
    thick(t, 32, 38, 32, 19, 3.8, ['s', 'S', 't'])
    thick(t, 41, 38, 48, 26, 3.1, ['s', 'S', 't'])
  })
  sprinkle(g, 'S', 't', 160, 5)
  for (const y of [28, 32, 36]) { g.set(32, y, 'c'); g.set(31, y, 'c'); g.set(33, y, 'c') }
  // arms (green) under the mugs
  part(g, (t) => {
    thick(t, 19, 40, 11, 49, 3.2, ['s', 'S', 't'])
    thick(t, 45, 40, 53, 49, 3.2, ['s', 'S', 't'])
  })
  // skirt
  part(g, (t) => {
    t.fill(
      (px, py) => py >= 45 && py < 62 && Math.abs(px - 32) <= 10 + (py - 45) * 0.78,
      (px, py, x) => (x % 5 === 0 ? 'V' : x % 5 === 1 || (px < 24 && py < 52) ? 'B' : py > 56 || x % 5 === 4 ? 'V' : 'U'),
    )
  })
  for (let y = 57; y < 60; y++) for (let x = 12; x < 52; x++) if (g.get(x, y) !== '.' && g.get(x, y) !== 'o') g.set(x, y, (x + y) % 4 < 2 ? 'h' : 'B')
  // apron with check
  part(g, (t) => {
    t.fill((px, py) => py >= 46 && py < 61 && Math.abs(px - 32) <= 7 + (py - 46) * 0.3, (_px, _py, x, y) => ((((x / 3) | 0) + ((y / 3) | 0)) % 2) ? 'h' : 'H')
    slab(t, 27, 44, 10, 2, ['h', 'H', 'H'])
  })
  // bodice + blouse puffs
  part(g, (t) => {
    blob(t, 21, 39, 5, 4.5, ['h', 'h', 'H'])
    blob(t, 43, 39, 5, 4.5, ['h', 'h', 'H'])
    t.fill((px, py) => py >= 34 && py < 46 && Math.abs(px - 32) <= 7.5 + (py - 34) * 0.12, (px, py) => (px < 28 ? 'R' : px > 36 ? 'Q' : py < 38 ? 'R' : 'P'))
  })
  for (let y = 38; y < 45; y += 2) { g.set(30, y, 'h'); g.set(34, y, 'h'); g.set(31, y + 1, 'h'); g.set(33, y + 1, 'h') }
  g.rect(28, 34, 8, 2, 'h') // collar
  // mugs (3 per side)
  for (const [mx, my] of [[3, 31], [0, 39], [7, 41]] as number[][]) {
    mug(g, mx, my)
    mug(g, 56 - mx, my)
  }
  // fists under the mugs
  part(g, (t) => {
    blob(t, 12, 50, 3.4, 3, ['s', 'S', 't'])
    blob(t, 52, 50, 3.4, 3, ['s', 'S', 't'])
  })
  // heads
  head(g, 13, 21, false, 'L')
  head(g, 32, 12, true, 'C')
  head(g, 51, 21, false, 'R')

  const E = (g2: Grid, x: number, y: number, f: string[]) => g2.stamp(f, x, y)
  const wide = ['.ooo.', 'oepeo', '.ooo.']
  const slit = ['ooooo', '.epe.', '.....']
  const lid = ['ooooo', 'oeeeo', '.ooo.']
  const ang = ['ooooo', 'oEpEo', '.EEE.']
  const eyes = (state: 'open' | 'blink' | 'angry') =>
    frameOf((f) => {
      const b = (x: number, y: number, up: boolean, w = 5) => {
        for (let i = 0; i < w; i++) f.set(x + i, y + (up ? (w - 1 - i) >> 1 : i >> 1), 'N')
      }
      const blinkE = ['.....', 'ooooo']
      const pick = (e: string[]) => (state === 'blink' ? blinkE : state === 'angry' ? ang : e)
      // LEFT head (14,20): one wide staring eye, one squint
      E(f, 7, 19, pick(wide)); E(f, 13, 19, pick(slit)); b(7, 16, false); b(13, 17, true)
      // CENTRE head (32,10): furious, both slanted
      E(f, 25, 9, pick(ang)); E(f, 33, 9, pick(ang)); b(25, 5, false, 6); b(32, 5, true, 6)
      // RIGHT head (50,20): sulky half-lidded, looking aside
      E(f, 45, 19, pick(lid)); E(f, 51, 19, pick(lid)); b(45, 17, false); b(51, 17, true)
    })
  const mouth = (kind: 'a' | 'b' | 'angry') =>
    frameOf((f) => {
      // left: sneer
      f.stamp(kind === 'a' ? ['.ooo...', 'o..ooo.'] : ['.oooo..', 'orrrooo', '.TTr..o'], 9, 25)
      // centre: shouting
      f.stamp(kind === 'a' ? ['.ooooooo.', 'oTTTTTTTo'] : ['.ooooooo.', 'oTrTrTrTo', 'orrrrrrro', '.ooooooo.'], 28, 16)
      // right: pout
      f.stamp(kind === 'a' ? ['..ooo..', '.o...o.'] : ['.ooooo.', 'orrrrro', '.ooooo.'], 47, 25)
      if (kind === 'angry') {
        f.stamp(['oooooo', 'oTrTro', '.oooo.'], 10, 25); f.stamp(['oooooooo', 'oTTrTTro', 'orrrrrro', '.oooooo.'], 28, 16); f.stamp(['oooooo', 'oTrTro', '.oooo.'], 48, 25)
      }
    })

  return {
    palette,
    flush: ['c', 'C'],
    back: [{ frame: g.rows() }],
    front: [],
    eyes: { open: eyes('open'), blink: eyes('blink'), angry: eyes('angry') },
    mouth: { a: mouth('a'), b: mouth('b'), angry: mouth('angry') },
    steam: [[6, 16], [58, 16], [21, 4]],
    rubble: rubblePile(['B', 'U', 'V'], (r) => {
      r.stamp(['.ww.', 'kkkkk', 'KKKKK', 'LLLLL'], 20, 54)
      r.stamp(['.ww.', 'kkkkk', 'KKKKK', 'LLLLL'], 42, 52)
      r.stamp(['.cc', 'cCC', '.c.'], 31, 47)
      r.stamp(['ss', 'SS'], 14, 55)
    }),
  }
}
