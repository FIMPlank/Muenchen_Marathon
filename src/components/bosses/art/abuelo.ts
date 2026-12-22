/** El Abuelo del Coll — grumpy old Valencian: straw sun hat, white moustache, cane, parked moped behind him. */
import { blob, frameOf, G, pair, part, rubblePile, slab, sprinkle, thick, type BossArt } from './kit'

const palette = {
  o: '#1c1218',
  f: '#e2a577', F: '#bd7c4d', t: '#8f5532', // weathered skin
  m: '#f4f1ea', n: '#c5c0b6', M: '#85807a', // white moustache / brows
  Y: '#f1d27a', y: '#d1a948', k: '#8f6a22', // straw hat
  R: '#c8322f', // hat band
  B: '#5f86b8', U: '#3d608f', V: '#25405f', // blue work jacket
  w: '#e8e2d0', W: '#b9b29c', // shirt
  P: '#6b5a48', Q: '#43372a', // trousers / boots
  c: '#a9763e', C: '#7a4f25', // cane
  g: '#9aa3ab', G: '#6b747c', // moped
  Z: '#3b3f44',
  e: '#fff6e6', p: '#22120a', r: '#3a0f18', T: '#ffffff', N: '#6a678a', a: '#e0705a',
}

export function abuelo(): BossArt {
  const g = G()
  // moped silhouette behind (left)
  part(g, (t) => {
    t.ellipse(10, 54, 6, 6, (px, py) => ((px - 10) ** 2 + (py - 54) ** 2 < 9 ? 'Z' : 'G'))
    slab(t, 6, 44, 12, 5, ['g', 'G', 'Z'])
    slab(t, 4, 40, 3, 5, ['g', 'G', 'Z'])
  })
  // boots + trousers
  part(g, (t) => {
    slab(t, 22, 50, 8, 9, ['P', 'P', 'Q'])
    slab(t, 34, 50, 8, 9, ['P', 'P', 'Q'])
    slab(t, 20, 58, 11, 5, ['Q', 'Q', 'Q'])
    slab(t, 33, 58, 11, 5, ['Q', 'Q', 'Q'])
  })
  // jacket / torso, slightly hunched
  part(g, (t) => {
    blob(t, 32.5, 40, 14, 12, ['B', 'U', 'V'])
  })
  part(g, (t) => {
    slab(t, 27, 30, 10, 14, ['w', 'w', 'W'])
  })
  g.rect(32, 31, 1, 14, 'W')
  g.set(33, 36, 'y'); g.set(33, 41, 'y')
  // cane (right hand)
  part(g, (t) => {
    slab(t, 52, 30, 3, 31, ['c', 'c', 'C'])
    blob(t, 50.5, 29, 4, 2.6, ['c', 'c', 'C'])
  })
  // arms
  part(g, (t) => {
    thick(t, 20, 32, 13, 43, 4.2, ['B', 'U', 'V'])
    thick(t, 45, 32, 53, 42, 4.2, ['B', 'U', 'V'])
  })
  part(g, (t) => {
    blob(t, 12.5, 45, 3.2, 3, ['f', 'F', 't'])
    blob(t, 53.5, 43.5, 3.2, 3, ['f', 'F', 't'])
  })
  // head
  part(g, (t) => {
    blob(t, 21.5, 19, 2.6, 3.3, ['f', 'F', 't'])
    blob(t, 42.5, 19, 2.6, 3.3, ['f', 'F', 't'])
    blob(t, 32, 18.5, 10, 9.6, ['f', 'F', 't'], -0.1)
  })
  blob(g, 32, 21.5, 3.2, 2.6, ['a', 'a', 'F'])
  sprinkle(g, 'f', 'F', 70, 5)
  // straw hat: wide brim + crown + red band
  part(g, (t) => {
    t.ellipse(32, 10.5, 19, 4, (_px, py) => (py < 9.5 ? 'Y' : py > 12 ? 'k' : 'y'))
    t.ellipse(32, 6.5, 10, 6.5, (_px, py) => (py < 4 ? 'Y' : py > 9 ? 'y' : 'Y'))
  })
  g.rect(22, 8, 20, 2, 'R')
  sprinkle(g, 'Y', 'y', 220, 3)
  sprinkle(g, 'y', 'k', 160, 4)
  // big white moustache
  part(g, (t) => {
    blob(t, 27, 25.5, 6.2, 2.6, ['m', 'n', 'M'])
    blob(t, 37, 25.5, 6.2, 2.6, ['m', 'n', 'M'])
    t.stamp(['..mm', '.mnn', 'mn..'], 18, 23)
    t.stamp(['mm..', 'nnm.', '..nm'], 43, 23)
  })

  const eye = ['.oooo', 'oeepo', '.oeeo']
  const eyeBlink = ['.oooo', 'ooooo']
  const eyeAng = ['oooooo', '.erepo', '..eepo']
  const brow = ['.....MM', '..MMMMM', 'MMMM...']
  const browAng = ['......M', '..MMMMM', 'MMMMM..']
  const eyes = (e: string[], b: string[], dy = 0) =>
    frameOf((f) => {
      pair(f, 64, b, 23, 13 + dy)
      pair(f, 64, e, 26, (16.5 + dy) | 0)
    })
  const mouthA = frameOf((f) => f.stamp(['.ooooo.', 'o.....o'], 29, 29))
  const mouthB = frameOf((f) => f.stamp(['.ooooo.', 'orrrrro', '.ooooo.'], 29, 29))
  const mouthAng = frameOf((f) => f.stamp(['ooooooo', 'oTrTrTo', 'orrrrro', '.ooooo.'], 29, 28))

  return {
    palette,
    flush: ['f', 'F', 't', 'a'],
    back: [{ frame: g.rows() }],
    front: [],
    eyes: { open: eyes(eye, brow), blink: eyes(eyeBlink, brow, 1), angry: eyes(eyeAng, browAng, 1) },
    mouth: { a: mouthA, b: mouthB, angry: mouthAng },
    steam: [[20, 13], [44, 13]],
    rubble: rubblePile(['Y', 'y', 'k'], (r) => {
      r.stamp(['.RRRRR.', 'YYYYYYY'], 22, 52)
      r.stamp(['cccccc', 'CCCCCC'], 34, 56)
      r.stamp(['.mmm', 'mnnn'], 14, 55)
    }),
  }
}
