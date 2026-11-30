/** Da Spatn-Brummbär — giant grumpy bear, Sepplhut, brewer's shovel planted in the floor. */
import { blob, frameOf, G, pair, part, rubblePile, slab, sprinkle, thick, type BossArt } from './kit'

const palette = {
  o: '#1a1018',
  f: '#c98d58', F: '#9a6238', t: '#643a1f', // fur
  c: '#f0c994', C: '#cf9c60', // belly / muzzle tan
  G: '#6aa456', H: '#43793c', I: '#264d2a', // felt hat
  R: '#e0443a', w: '#f4ead0', W: '#a89b78', // cord + gamsbart
  i: '#eef3ff', J: '#a3afcc', K: '#5b6590', // steel
  y: '#dcab66', x: '#a56a35', z: '#683f20', // wood
  l: '#b57a3e', L: '#85521f', k: '#4c2d12', // leather vest
  e: '#fff4de', p: '#1c0e08', n: '#241218', r: '#3c0f1a', T: '#ffffff', Y: '#ffd25a', E: '#ff5a3a',
}

export function spaten(): BossArt {
  const g = G()
  // shovel: wooden shaft + T-grip, round steel blade planted in the floor
  part(g, (t) => {
    slab(t, 53, 22, 3, 36, ['y', 'x', 'z'])
    slab(t, 49, 19, 11, 4, ['y', 'x', 'z'])
    t.fill(
      (px, py) => py >= 52 && py <= 62.5 && ((px - 54.5) / 6.2) ** 2 + ((py - 56.5) / 6.4) ** 2 <= 1,
      (px, py) => (px < 52 ? 'i' : px > 57 || py > 60 ? 'K' : 'J'),
    )
  })
  g.set(54, 55, 'Y'); g.set(55, 55, 'Y')
  // legs/feet
  part(g, (t) => {
    blob(t, 24.5, 55, 6.4, 6, ['f', 'F', 't'])
    blob(t, 40.5, 55, 6.4, 6, ['f', 'F', 't'])
    t.rect(19, 59, 11, 3, 'F'); t.rect(35, 59, 11, 3, 'F')
  })
  for (const x of [20, 23, 26]) g.set(x + 1, 61, 'w')
  for (const x of [36, 39, 42]) g.set(x + 1, 61, 'w')
  // body, belly, leather vest
  part(g, (t) => {
    blob(t, 32, 41, 19.5, 15.5, ['f', 'F', 't'], -0.05)
  })
  blob(g, 32, 46, 11, 9.5, ['c', 'c', 'C'])
  sprinkle(g, 'f', 'F', 110, 3)
  part(g, (t) => {
    slab(t, 21, 30, 5, 17, ['l', 'L', 'k'])
    slab(t, 38, 30, 5, 17, ['l', 'L', 'k'])
  })
  g.set(23, 33, 'Y'); g.set(40, 33, 'Y'); g.set(23, 38, 'Y'); g.set(40, 38, 'Y')
  // left arm hanging (paw on belly)
  part(g, (t) => {
    thick(t, 15, 32, 13, 46, 5.2, ['f', 'F', 't'])
    blob(t, 14, 49, 4.2, 3.4, ['f', 'F', 't'])
  })
  for (const x of [11, 14, 17]) g.set(x, 52, 'w')
  // right arm: paw on the shovel
  part(g, (t) => {
    thick(t, 49, 32, 53, 42, 5.2, ['f', 'F', 't'])
    blob(t, 54, 44, 4.4, 3.8, ['f', 'F', 't'])
  })
  g.rect(51, 47, 1, 1, 'w'); g.rect(54, 48, 1, 1, 'w'); g.rect(57, 47, 1, 1, 'w')
  // head: ears, face, muzzle
  part(g, (t) => {
    blob(t, 19.5, 12.5, 4.4, 4.2, ['f', 'F', 't'])
    blob(t, 44.5, 12.5, 4.4, 4.2, ['f', 'F', 't'])
  })
  g.ellipse(19.5, 13, 2, 2, 'C'); g.ellipse(44.5, 13, 2, 2, 'C')
  part(g, (t) => {
    blob(t, 32, 19, 12.5, 11, ['f', 'F', 't'], -0.1)
  })
  blob(g, 32, 24.5, 7, 5.2, ['c', 'c', 'C'])
  g.stamp(['nnnnn', 'nnnnn', '.nnn.'], 29.5 | 0, 20)
  g.set(30, 20, 'w')
  // Sepplhut
  part(g, (t) => {
    t.ellipse(32, 9.5, 15, 3.6, (_px, py) => (py < 8.5 ? 'G' : py > 11 ? 'I' : 'H'))
    t.fill(
      (px, py) => py >= 0.5 && py < 9.5 && Math.abs(px - 32) <= 9.5 - (9.5 - py) * 0.18 - (py < 3 ? (3 - py) * 1.4 : 0),
      (px, py) => (px < 27 ? 'G' : px > 38 ? 'I' : py < 3 ? 'G' : 'H'),
    )
  })
  g.rect(23, 6, 18, 2, 'R'); g.rect(23, 8, 18, 1, 'I')
  // gamsbart
  part(g, (t) => {
    t.stamp(['..ww.', '.wwww', 'wwwWw', '.wWW.', '..W..'], 38, 0)
  })

  const eye = ['.oooo', 'opepo', '.oooo']
  const eyeBlink = ['.....', 'ooooo']
  const eyeAng = ['ooooo', 'oEpEo', '.oooo']
  const brow = ['.....nnn', 'nnnnnnn.', '..nnn...']
  const eyes = (e: string[], dy = 0, ang = false) =>
    frameOf((f) => {
      pair(f, 64, ang ? ['......nn', '..nnnnnn', 'nnnnn...'] : brow, 23, 13 + dy)
      pair(f, 64, e, 25, 17 + dy)
    })
  const mouthA = frameOf((f) => f.stamp(['.nnnnnnn.', 'n.......n'], 27.5 | 0, 27))
  const mouthB = frameOf((f) => f.stamp(['.nnnnnnn.', 'nrrrrrrrn', '.nrrrrrn.', '..nnnnn..'], 27, 27))
  const mouthAng = frameOf((f) => f.stamp(['nnnnnnnnn', 'nTrTrTrTn', 'nrrrrrrrn', '.nrrrrrn.', '..nnnnn..'], 27, 26))

  return {
    palette,
    flush: ['f', 'F', 't', 'c', 'C'],
    back: [{ frame: g.rows() }],
    front: [],
    eyes: { open: eyes(eye), blink: eyes(eyeBlink, 1), angry: eyes(eyeAng, 1, true) },
    mouth: { a: mouthA, b: mouthB, angry: mouthAng },
    steam: [[17, 10], [47, 10]],
    rubble: rubblePile(['f', 'F', 't'], (r) => {
      r.stamp(['..GGGGG..', '.GGHHHHG.', 'GHHHHHHHI', '.IIIIIII.'], 18, 51)
      r.stamp(['..ww', '.wWW'], 27, 48)
      r.stamp(['.iiii', 'iJJJK', '.KKK.'], 44, 54)
    }),
  }
}
