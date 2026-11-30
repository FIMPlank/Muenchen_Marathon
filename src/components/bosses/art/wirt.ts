/** Da Wirt — grumpy innkeeper: handlebar moustache, towel over the shoulder, fists on hips. */
import { blob, frameOf, G, pair, part, rubblePile, slab, thick, type BossArt } from './kit'

const palette = {
  o: '#1c1218',
  f: '#f4b48c', F: '#d68a60', t: '#a45a3c',
  m: '#eceaf4', n: '#b3b0c9', M: '#78758f',
  h: '#fff6ea', H: '#d3cab6', j: '#9d947f',
  G: '#5fa05a', g: '#3c7240', I: '#244a2c',
  B: '#5380e0', U: '#3454b4', V: '#1f3274',
  w: '#fffaf0', v: '#6a9af0',
  K: '#5a3d28', Q: '#2e1e14',
  Y: '#e8c070', a: '#e0705a',
  e: '#fff6e6', p: '#22120a', r: '#3a0f18', T: '#ffffff', N: '#6a678a',
}

export function wirt(): BossArt {
  const g = G()
  // boots + legs
  part(g, (t) => {
    slab(t, 20, 57, 12, 6, ['K', 'K', 'Q'])
    slab(t, 33, 57, 12, 6, ['K', 'K', 'Q'])
  })
  // shirt torso + belly
  part(g, (t) => {
    blob(t, 32.5, 41, 15.5, 12.5, ['h', 'h', 'H'])
  })
  // vest (open) + buttons
  part(g, (t) => {
    slab(t, 18, 30, 8, 16, ['G', 'g', 'I'])
    slab(t, 39, 30, 8, 16, ['G', 'g', 'I'])
  })
  g.set(24, 36, 'Y'); g.set(24, 41, 'Y'); g.set(41, 36, 'Y'); g.set(41, 41, 'Y')
  // long blue apron
  part(g, (t) => {
    t.fill((px, py) => py >= 38 && py < 59 && Math.abs(px - 32) <= 10.5 + (py - 38) * 0.1, (px, py, x) => (px < 25 && py < 52 ? 'B' : x % 6 === 5 || px > 38 ? 'V' : 'U'))
    slab(t, 26, 38, 12, 3, ['B', 'U', 'V'])
  })
  g.rect(29, 44, 7, 4, 'V'); g.rect(30, 45, 5, 2, 'U') // pocket
  // arms akimbo
  part(g, (t) => {
    thick(t, 20, 31, 11, 41, 4.2, ['h', 'H', 'j'])
    thick(t, 45, 31, 54, 41, 4.2, ['h', 'H', 'j'])
  })
  part(g, (t) => {
    thick(t, 11, 42, 19, 48, 3.2, ['f', 'F', 't'])
    thick(t, 54, 42, 46, 48, 3.2, ['f', 'F', 't'])
    blob(t, 20, 48.5, 3, 2.8, ['f', 'F', 't'])
    blob(t, 45, 48.5, 3, 2.8, ['f', 'F', 't'])
  })
  g.rect(8, 40, 6, 2, 'h'); g.rect(51, 40, 6, 2, 'h')
  // towel over the left shoulder
  part(g, (t) => {
    slab(t, 17, 26, 8, 22, ['w', 'w', 'H'])
    t.rect(17, 31, 8, 2, 'v'); t.rect(17, 37, 8, 2, 'v'); t.rect(17, 43, 8, 2, 'v')
    t.rect(25, 26, 8, 4, 'w')
  })
  // head
  part(g, (t) => {
    blob(t, 21.5, 18, 2.6, 3.3, ['f', 'F', 't'])
    blob(t, 42.5, 18, 2.6, 3.3, ['f', 'F', 't'])
    blob(t, 32, 17.5, 10, 9.6, ['f', 'F', 't'], -0.1)
  })
  // grey side hair / bald top
  part(g, (t) => {
    t.rect(22, 13, 2, 5, 'm'); t.rect(40, 13, 2, 5, 'm')
    t.rect(23, 11, 2, 2, 'n'); t.rect(39, 11, 2, 2, 'n')
  })
  g.rect(26, 8, 12, 1, 'f'); g.set(27, 9, 'f'); g.set(28, 9, 'f')
  blob(g, 32, 20.5, 3.2, 2.6, ['a', 'a', 'F'])
  // handlebar moustache
  part(g, (t) => {
    blob(t, 27, 24.5, 6, 2.5, ['m', 'n', 'M'])
    blob(t, 37, 24.5, 6, 2.5, ['m', 'n', 'M'])
    t.stamp(['..mm', '.mnn', 'mn..'], 18, 22)
    t.stamp(['mm..', 'nnm.', '..nm'], 43, 22)
  })

  const eye = ['.oooo', 'oeepo', '.oeeo']
  const eyeBlink = ['.oooo', 'ooooo']
  const eyeAng = ['oooooo', '.erepo', '..eepo']
  const brow = ['.....MM', '..MMMMM', 'MMMM...']
  const browAng = ['......M', '..MMMMM', 'MMMMM..']
  const eyes = (e: string[], b: string[], dy = 0) =>
    frameOf((f) => {
      pair(f, 64, b, 23, 12 + dy)
      pair(f, 64, e, 26, 15.5 + dy | 0)
    })
  const mouthA = frameOf((f) => f.stamp(['.ooooo.', 'o.....o'], 29, 28))
  const mouthB = frameOf((f) => f.stamp(['.ooooo.', 'orrrrro', '.ooooo.'], 29, 28))
  const mouthAng = frameOf((f) => f.stamp(['ooooooo', 'oTrTrTo', 'orrrrro', '.ooooo.'], 29, 27))

  return {
    palette,
    flush: ['f', 'F', 't', 'a'],
    back: [{ frame: g.rows() }],
    front: [],
    eyes: { open: eyes(eye, brow), blink: eyes(eyeBlink, brow, 1), angry: eyes(eyeAng, browAng, 1) },
    mouth: { a: mouthA, b: mouthB, angry: mouthAng },
    steam: [[20, 12], [44, 12]],
    rubble: rubblePile(['B', 'U', 'V'], (r) => {
      r.stamp(['wwwww', 'vvvvv', 'wwwww'], 22, 53)
      r.stamp(['.mmmm', 'mmnnn', 'nn...'], 36, 52)
      r.stamp(['GGG', 'ggg'], 16, 56)
    }),
  }
}
