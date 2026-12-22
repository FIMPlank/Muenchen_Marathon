/** La Subida — a grumpy, sweating mountain with a snowy cap and a punishing sun. */
import { blob, frameOf, G, pair, part, rubblePile, sprinkle, type BossArt } from './kit'

const palette = {
  o: '#1c1218',
  s: '#b9a68c', S: '#8d7a63', d: '#5e4e3d', // rock
  v: '#6f9a54', V: '#4a7038', // moss
  w: '#ffffff', W: '#d6e4f3', I: '#9db6d3', // snow
  Y: '#ffd04a', y: '#f2a424', // sun
  q: '#8fd2ff', // sweat
  M: '#4a3b2c', // brows
  K: '#5a3d28', Q: '#2e1e14',
  e: '#fff6e6', p: '#22120a', r: '#3a0f18', T: '#ffffff', N: '#6a678a', a: '#e0705a',
}

export function subida(): BossArt {
  const g = G()
  // sun top right
  part(g, (t) => {
    blob(t, 53, 10, 5, 5, ['Y', 'Y', 'y'])
    for (const [x0, y0, x1, y1] of [[53, 2, 53, 3], [60, 10, 61, 10], [47, 10, 46, 10], [58, 5, 59, 4], [48, 5, 47, 4]]) t.line(x0, y0, x1, y1, 'Y')
  })
  // mountain body: triangle-ish with wobble
  part(g, (t) => {
    t.fill(
      (px, py) => py > 4 && py < 62 && Math.abs(px - 31.5) <= 3 + (py - 4) * 0.5,
      (px, py, x, y) => {
        const lit = px < 31.5 - (py - 4) * 0.1
        const noise = (x * 7 + y * 13) % 11
        if (!lit && noise < 3) return 'd'
        return lit ? (noise < 2 ? 'S' : 's') : noise < 5 ? 'd' : 'S'
      },
    )
  })
  // snow cap with zig-zag edge
  part(g, (t) => {
    t.fill(
      (px, py) => py > 4 && py < 17 + ((px | 0) % 4 < 2 ? 3 : 0) + ((px | 0) % 7 === 0 ? 2 : 0) && Math.abs(px - 31.5) <= 3 + (py - 4) * 0.5,
      (px, py) => (px < 31.5 ? (py > 15 ? 'W' : 'w') : py > 12 ? 'I' : 'W'),
    )
  })
  // moss + boulders at the foot
  g.fill((px, py) => py > 54 && py < 62 && Math.abs(px - 31.5) <= 3 + (py - 4) * 0.5, (_px, _py, x, y) => ((x + y * 3) % 5 === 0 ? 'V' : (x * 5 + y) % 7 === 0 ? 'v' : '.'))
  part(g, (t) => {
    blob(t, 8, 58, 5, 4, ['s', 'S', 'd'])
    blob(t, 56, 58, 6, 4.4, ['s', 'S', 'd'])
  })
  sprinkle(g, 's', 'S', 120, 5)
  // sweat drops
  g.stamp(['.q.', 'qqq', '.q.'], 13, 22)
  g.stamp(['.q.', 'qqq', '.q.'], 49, 32)
  g.stamp(['.q', 'qq'], 17, 40)

  const eye = ['.oooo', 'oeepo', '.oeeo']
  const eyeBlink = ['.oooo', 'ooooo']
  const eyeAng = ['oooooo', '.erepo', '..eepo']
  const brow = ['.....MM', '..MMMMM', 'MMMM...']
  const browAng = ['......M', '..MMMMM', 'MMMMM..']
  const eyes = (e: string[], b: string[], dy = 0) =>
    frameOf((f) => {
      pair(f, 64, b, 23, 24 + dy)
      pair(f, 64, e, 25, (27.5 + dy) | 0)
    })
  const mouthA = frameOf((f) => f.stamp(['o.....o', '.ooooo.'], 29, 38))
  const mouthB = frameOf((f) => f.stamp(['.ooooo.', 'orrrrro', '.ooooo.'], 29, 37))
  const mouthAng = frameOf((f) => f.stamp(['ooooooo', 'oTrTrTo', 'orrrrro', '.ooooo.'], 29, 36))

  return {
    palette,
    flush: ['s', 'S'],
    back: [{ frame: g.rows() }],
    front: [],
    eyes: { open: eyes(eye, brow), blink: eyes(eyeBlink, brow, 1), angry: eyes(eyeAng, browAng, 1) },
    mouth: { a: mouthA, b: mouthB, angry: mouthAng },
    steam: [[22, 22], [42, 22]],
    rubble: rubblePile(['s', 'S', 'd'], (r) => {
      r.stamp(['.www', 'wWWW'], 26, 50)
      r.stamp(['vvv', 'VVV'], 16, 57)
    }),
  }
}
