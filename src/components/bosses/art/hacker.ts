/** Da Pschorr-Hacker — burly woodcutter-brewer, hatchet, big beard, rolled sleeves. */
import { blob, frameOf, G, pair, part, rubblePile, slab, sprinkle, thick, tufts, type BossArt } from './kit'

const palette = {
  o: '#1c1218',
  f: '#f5b78a', F: '#d98a5c', t: '#a85a3a', // skin
  b: '#f09a48', B: '#bc6226', D: '#7a3a16', // beard
  n: '#7a4a2a', N: '#4a2a18', // hair + brows
  R: '#ee5248', S: '#b8303a', U: '#6e1a26', T: '#fff1df', // red check shirt
  l: '#c98a4c', L: '#9a6232', k: '#5e3718', // leather apron
  v: '#7f9a56', V: '#566d3c', u: '#38492a', // loden trousers
  K: '#5a3d28', Q: '#2e1e14', // boots
  i: '#f2f6ff', I: '#a9b4d0', J: '#5c668c', // steel
  y: '#d9a15d', x: '#a56a35', z: '#6a4020', // handle
  e: '#fff6e6', p: '#22120a', r: '#3a0f18', T2: '#fff', a: '#e0705a',
}

export function hacker(): BossArt {
  const g = G()
  // hatchet (behind the raised arm)
  part(g, (t) => {
    slab(t, 52, 10, 3, 46, ['y', 'x', 'z'])
    t.fill(
      (px, py) => px >= 44 && px <= 55 && py >= 4 && py <= 17 && (px - 55) ** 2 / 100 + ((py - 10.5) / 7) ** 2 * (px < 52 ? 1 : 0.2) <= 1.1,
      (_px, py) => (py < 8 ? 'i' : py > 14 ? 'J' : 'I'),
    )
  })
  g.stamp(['i', 'i', 'i', 'i'], 44, 7)
  // legs + boots
  part(g, (t) => {
    slab(t, 20, 48, 11, 11, ['v', 'V', 'u'])
    slab(t, 33, 48, 11, 11, ['v', 'V', 'u'])
    slab(t, 18, 58, 14, 5, ['K', 'K', 'Q'])
    slab(t, 33, 58, 14, 5, ['K', 'K', 'Q'])
  })
  g.rect(31, 52, 2, 7, '.')
  // torso: red checked shirt, very wide
  part(g, (t) => {
    t.fill(
      (px, py) => ((px - 31.5) / 17.5) ** 2 + ((py - 38) / 12) ** 2 <= 1,
      (px, py, x, y) => {
        const chk = ((x >> 1) + (y >> 1)) % 2
        const lit = px < 26 && py < 34
        const dark = px > 40 || py > 46
        if (dark) return chk ? 'U' : 'S'
        return chk ? 'S' : lit ? 'T' : 'R'
      },
    )
  })
  // leather apron + strap
  part(g, (t) => {
    slab(t, 24, 42, 15, 12, ['l', 'L', 'k'])
    slab(t, 26, 31, 2, 12, ['l', 'L', 'k'])
    slab(t, 36, 31, 2, 12, ['l', 'L', 'k'])
    slab(t, 28, 46, 7, 4, ['L', 'k', 'k'])
  })
  g.set(31, 47, 'y'); g.set(32, 47, 'y')
  // left arm: hand on hip (sleeve rolled to the elbow)
  part(g, (t) => {
    thick(t, 16, 33, 11, 42, 4.4, ['R', 'S', 'U'])
  })
  part(g, (t) => {
    thick(t, 11, 43, 20, 47, 3.3, ['f', 'F', 't'])
    blob(t, 21, 47.5, 3, 3, ['f', 'F', 't'])
  })
  g.rect(9, 41, 7, 2, 'T') // rolled cuff
  // right arm raised, fist round handle
  part(g, (t) => {
    thick(t, 46, 33, 52, 41, 4.4, ['R', 'S', 'U'])
  })
  g.rect(48, 38, 7, 2, 'T')
  part(g, (t) => {
    blob(t, 53.5, 43, 4, 3.4, ['f', 'F', 't'])
  })
  g.set(52, 42, 'o'); g.set(55, 42, 'o')
  // head: ears, face, hair
  part(g, (t) => {
    blob(t, 21, 18, 2.6, 3.2, ['f', 'F', 't'])
    blob(t, 43, 18, 2.6, 3.2, ['f', 'F', 't'])
    blob(t, 32, 17.5, 10.5, 9.5, ['f', 'F', 't'], -0.1)
  })
  part(g, (t) => {
    t.ellipse(32, 10, 10.5, 4.4, (_px, py) => (py < 8.5 ? 'n' : py > 11 ? 'N' : 'n'))
    t.rect(21, 11, 2, 7, 'n'); t.rect(41, 11, 2, 7, 'n')
  })
  sprinkle(g, 'n', 'N', 140, 7)
  // big red nose
  blob(g, 32, 20, 2.8, 2.4, ['a', 'a', 'F'])
  // beard + moustache
  part(g, (t) => {
    tufts(t, 32, 28.5, 10.5, 2.6, 7, 0.1, ['b', 'B', 'D'], 0.95)
  })
  g.fill((px, py) => py < 22 || py > 38 || Math.abs(px - 32) > 9, '.') // keep beard below the cheeks
  sprinkle(g, 'B', 'D', 120, 9)
  sprinkle(g, 'B', 'b', 90, 11)
  part(g, (t) => {
    blob(t, 27.5, 24.5, 5.2, 2.2, ['b', 'B', 'D'])
    blob(t, 36.5, 24.5, 5.2, 2.2, ['b', 'B', 'D'])
  })

  const eye = ['.oooo', 'oeepo', '.oeeo']
  const eyeBlink = ['.oooo', 'ooooo']
  const eyeAng = ['oooooo', '.erepo', '..eepo']
  const brow = ['.....NN', '..NNNNN', 'NNNN...']
  const browAng = ['......N', '..NNNNN', 'NNNNN..']
  const eyes = (e: string[], b: string[], dy = 0) =>
    frameOf((f) => {
      pair(f, 64, b, 22, 12 + dy)
      pair(f, 64, e, 25, 15.5 + dy | 0)
    })
  const mouthA = frameOf((f) => f.stamp(['.DDDDDDD.', 'D.......D'], 28, 28))
  const mouthB = frameOf((f) => f.stamp(['.oooooo.', 'orrrrrro', '.oooooo.'], 28, 27))
  const mouthAng = frameOf((f) => f.stamp(['oooooooo', 'oTT2TT2o', 'orrrrrro', '.oooooo.'], 28, 27))

  return {
    palette,
    flush: ['f', 'F', 't', 'a'],
    back: [{ frame: g.rows() }],
    front: [],
    eyes: { open: eyes(eye, brow), blink: eyes(eyeBlink, brow, 1), angry: eyes(eyeAng, browAng, 1) },
    mouth: { a: mouthA, b: mouthB, angry: mouthAng },
    steam: [[20, 14], [44, 14]],
    rubble: rubblePile(['R', 'S', 'U'], (r) => {
      r.stamp(['.iiiii', 'IIJJJi', '.JJJ..'], 40, 52)
      r.stamp(['yyyyyy'], 20, 56); r.stamp(['bbbb', 'BBBB'], 28, 52)
    }),
  }
}
