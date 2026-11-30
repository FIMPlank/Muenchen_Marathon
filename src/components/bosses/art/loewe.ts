/** Da Oide Löwengrantler — ancient grey-maned lion, Lederhosen, walking stick, arms crossed. */
import { blob, thick, frameOf, G, pair, part, rubblePile, slab, sprinkle, tufts, type BossArt } from './kit'

const palette = {
  o: '#1b1422',
  m: '#f1f0f7', n: '#bdbad2', M: '#7f7b9e', // grey mane
  f: '#f8d98f', F: '#e0a95a', t: '#a9692f', // fur
  c: '#fff1cf', // muzzle cream
  h: '#f7f2e6', H: '#cbc3ac', // shirt
  l: '#cd8d4e', L: '#9c6233', k: '#5d3519', // leather
  g: '#5fbd5e', G: '#2f7a3a', // green straps
  y: '#e7b872', x: '#a96d32', z: '#684121', // wood
  e: '#fff8e8', p: '#24120a', r: '#3d0f1c', T: '#ffffff', N: '#4a2430', Y: '#ffd25a', a: '#ff9eb0',
}

export function loewe(): BossArt {
  const g = G()
  // walking stick (behind everything), crook on top
  part(g, (t) => {
    slab(t, 52, 28, 3, 33, ['y', 'x', 'z'])
    blob(t, 53.5, 26, 4, 3, ['y', 'x', 'z'])
  })
  // boots + bare legs + lederhosen shorts
  part(g, (t) => {
    slab(t, 20, 59, 12, 4, ['l', 'L', 'k'])
    slab(t, 33, 59, 12, 4, ['l', 'L', 'k'])
    slab(t, 23, 54, 7, 6, ['f', 'F', 't'])
    slab(t, 35, 54, 7, 6, ['f', 'F', 't'])
    slab(t, 21, 45, 10, 11, ['l', 'L', 'k'])
    slab(t, 34, 45, 10, 11, ['l', 'L', 'k'])
  })
  g.rect(31, 49, 3, 7, '.')
  g.rect(22, 54, 8, 1, 'k'); g.rect(35, 54, 8, 1, 'k')
  g.set(26, 50, 'y'); g.set(38, 50, 'y') // stitching
  // torso (white shirt) + sleeves
  part(g, (t) => {
    blob(t, 32.5, 40, 12.5, 9, ['h', 'h', 'H'])
    blob(t, 19, 41, 4.5, 7, ['h', 'h', 'H'])
    blob(t, 46, 41, 4.5, 7, ['h', 'h', 'H'])
  })
  // lederhosen bib + suspenders
  part(g, (t) => {
    slab(t, 27, 44, 11, 8, ['l', 'L', 'k'])
    slab(t, 26, 35, 3, 10, ['g', 'g', 'G'])
    slab(t, 36, 35, 3, 10, ['g', 'g', 'G'])
    slab(t, 26, 43, 13, 3, ['g', 'g', 'G'])
  })
  g.rect(31, 43, 3, 3, 'Y'); g.set(32, 44, 'x')
  // mane (big, bushy, grey) over the shoulders
  part(g, (t) => {
    tufts(t, 32, 22, 16.5, 3.2, 14, 0.5, ['m', 'n', 'M'], 1.05)
  })
  sprinkle(g, 'n', 'm', 110, 4)
  sprinkle(g, 'n', 'M', 90, 5)
  // crossed forearms (X) with paws
  part(g, (t) => {
    thick(t, 18, 47, 42, 41, 2.9, ['f', 'F', 't'])
  })
  part(g, (t) => {
    thick(t, 22, 40, 46, 47, 2.9, ['f', 'F', 't'])
    blob(t, 47, 47.5, 3, 3, ['f', 'F', 't'])
  })
  g.set(46, 50, 'o'); g.set(48, 50, 'o'); g.set(50, 49, 'o')
  // ears
  part(g, (t) => {
    blob(t, 20.5, 10, 3.6, 3.4, ['f', 'F', 't'])
    blob(t, 43.5, 10, 3.6, 3.4, ['f', 'F', 't'])
  })
  g.set(20, 10, 'a'); g.set(21, 10, 'a'); g.set(20, 11, 'a'); g.set(43, 10, 'a'); g.set(42, 10, 'a'); g.set(43, 11, 'a')
  // face
  part(g, (t) => {
    blob(t, 32, 22, 10, 9.5, ['f', 'F', 't'], -0.1)
  })
  // muzzle
  blob(g, 28.5, 27.5, 4.6, 3.8, ['c', 'c', 'h'])
  blob(g, 35.5, 27.5, 4.6, 3.8, ['c', 'c', 'h'])
  // nose
  g.stamp(['NNNNN', '.NNN.', '..N..'], 30, 23)
  g.set(31, 23, 'a')
  // forehead wrinkles
  for (const x of [28, 29, 30, 34, 35, 36]) g.set(x, 15, 't')
  g.rect(31, 13, 2, 2, 'F')
  // beard tuft under chin
  part(g, (t) => {
    tufts(t, 32, 33.5, 5.4, 2.4, 5, 0.2, ['m', 'n', 'M'], 0.8)
  })

  const eyeOpen = ['.ooooo', 'oeeppe', '.oeppe']
  const eyeBlink = ['.ooooo', 'oooooo']
  const eyeAng = ['oooooo', '.eepp.', '..eep.']
  const brow = ['.....nnn', '.nnnnnMM', 'nnnnMM..']
  const browAng = ['......nn', '..nnnnMM', 'nnnnMM..']
  const eyes = (eye: string[], b: string[], dy = 0) =>
    frameOf((e) => {
      pair(e, 64, b, 22, 14 + dy)
      pair(e, 64, eye, 24, 19 + dy)
    })
  const mouthFrown = frameOf((m) => {
    m.stamp(['.ooooooooo.', 'oo.......oo', 'o.........o'], 26.5 | 0, 31)
  })
  const mouthB = frameOf((m) => {
    m.stamp(['.ooooooooo.', 'oorrrrrrroo', 'o.rrrrrrr.o', '..ooooooo..'], 26, 31)
  })
  const mouthAng = frameOf((m) => {
    m.stamp(['.ooooooooo.', 'oTTrTTrTToo', 'orrrrrrrrro', 'orrrrrrrrro', '.ooooooooo.'], 26, 30)
  })

  return {
    palette,
    flush: ['f', 'F', 't', 'c', 'h', 'H'],
    back: [{ frame: g.rows() }],
    front: [],
    eyes: { open: eyes(eyeOpen, brow), blink: eyes(eyeBlink, brow, 1), angry: eyes(eyeAng, browAng, 1) },
    mouth: { a: mouthFrown, b: mouthB, angry: mouthAng },
    steam: [[20, 8], [44, 8]],
    rubble: rubblePile(['m', 'n', 'M'], (r) => {
      r.stamp(['..yyyy', 'yyxxxy', '.zzzzz'], 47, 52)
      r.rect(22, 56, 6, 2, 'l'); r.rect(24, 55, 3, 1, 'g')
    }),
  }
}
