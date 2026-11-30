/** Kellermeister Gustl, da Fasslgeist — grumpy ghost rising from a barrel, cellar apron, candle. */
import { blob, frameOf, G, part, rubblePile, slab, thick, type BossArt } from './kit'

const palette = {
  o: '#140f24', q: '#17304f',
  a: '#eafcff', b: '#a9dcf3', c: '#6aa6d6', // ghost
  y: '#d9a15d', x: '#a56a35', z: '#683f20', // barrel wood
  i: '#c4cde4', I: '#7d86a6', J: '#464c6c', // iron hoops
  A: '#4f8aa8', B: '#33607c', C: '#1e3a52', // apron
  K: '#7e9a5c', L: '#566f43', M: '#374a2d', // cap
  Y: '#ffe07a', u: '#c48a1f', // brass
  w: '#fff6dc', W: '#d9cdb0', // candle
  m: '#f7fdff', n: '#bcd7e8', // moustache
  v: '#0a0716', e: '#ffe84a', E: '#ff6a3a', r: '#32101c', p: '#0d1a2b', f: '#ffd24a', F: '#ff8a1f', d: '#fff8c0',
}

export function augustiner(): BossArt {
  // --- barrel (static) ---
  const T = 48 // barrel top
  const HW = 17 // half width
  const bulge = (py: number) => HW + 2.2 * Math.sin(((py - T) / (62 - T)) * Math.PI)
  const barrel = G()
  part(barrel, (t) => {
    t.fill(
      (px, py) => py >= T && py < 62 && Math.abs(px - 32) <= bulge(py),
      (px, py, x) => {
        const k = x % 5
        const edge = Math.abs(px - 32) / bulge(py)
        if (edge > 0.84) return 'z'
        if (k === 0) return 'z'
        if (k === 1) return 'y'
        return edge < 0.4 && k === 2 ? 'y' : 'x'
      },
    )
    t.ellipse(32, T, HW + 0.5, 3.4, 'x') // top rim
  })
  for (const [y0, hh] of [[T + 3, 2], [58, 2]] as number[][])
    for (let y = y0; y < y0 + hh; y++)
      for (let x = 10; x < 55; x++)
        if (barrel.get(x, y) !== '.' && barrel.get(x, y) !== 'o') barrel.set(x, y, y === y0 ? 'i' : 'I')
  for (const x of [18, 26, 38, 46]) { barrel.set(x, T + 3, 'J'); barrel.set(x, 58, 'J') }
  barrel.ellipse(32, T, HW - 2.6, 2.4, 'v')
  barrel.stamp(['..uu..', '.uYYu.', '.uYYu.', '..uu..'], 29, 53)
  barrel.stamp(['.uuuuu'], 29, 57)
  // --- ghost body ---
  const body = G()
  part(body, (t) => {
    t.ellipse(32, 17, 10.5, 9.5, (px, py) => (px < 27 && py < 13 ? 'a' : py > 22 ? 'c' : 'b'))
    t.fill(
      (px, py) => {
        const w = py < 33 ? 11.5 + (py - 22) * 0.35 : 15.2 - (py - 33) * 0.55
        return py >= 22 && py <= T + 1 && Math.abs(px - 32) <= w
      },
      (px, py) => (py < 30 && px < 30 ? 'a' : py > 41 || px > 42 ? 'c' : 'b'),
    )
    t.line(15, T - 1, 12, T - 5, 'b'); t.line(49, T - 1, 52, T - 5, 'b'); t.set(11, T - 6, 'a'); t.set(53, T - 6, 'a')
    t.line(14, T - 3, 10, T - 3, 'b'); t.line(50, T - 3, 54, T - 3, 'b')
  }, 'q')
  // --- apron (opaque) ---
  const apron = G()
  part(apron, (t) => {
    slab(t, 25, 33, 14, 10, ['A', 'B', 'C'])
    slab(t, 27, 31, 10, 3, ['A', 'B', 'C'])
    slab(t, 25, 28, 2, 5, ['B', 'B', 'C'])
    slab(t, 37, 28, 2, 5, ['B', 'B', 'C'])
    slab(t, 28, 37, 5, 3, ['B', 'C', 'C'])
  })
  // --- crossed ghost arms (translucent) ---
  const arms = G()
  part(arms, (t) => {
    thick(t, 19, 39, 41, 35, 2.5, ['a', 'b', 'c'])
    thick(t, 24, 34, 46, 39, 2.5, ['a', 'b', 'c'])
  }, 'q')
  // --- candle arm + holder ---
  const candle = G()
  part(candle, (t) => {
    thick(t, 42, 31, 50, 30, 2.3, ['a', 'b', 'c'])
  }, 'q')
  part(candle, (t) => {
    slab(t, 48, 20, 4, 9, ['w', 'w', 'W'])
    t.stamp(['uYYYYu', '.uuuu.'], 47, 29)
  })
  const flame = (alt: boolean) =>
    frameOf((f) => {
      const y = alt ? 14 : 15
      f.stamp(alt ? ['..F..', '.FfF.', '.FfdF', '.FfdF', '..FF.'] : ['.F...', '.FfF.', 'FfdfF', 'FfdfF', '.FFF.'], 47, y)
      f.set(49, 19, 'w'); f.set(50, 19, 'w')
    })
  // --- moustache + cap (opaque) ---
  const face = G()
  part(face, (t) => {
    blob(t, 29, 24.2, 4.6, 2.0, ['m', 'm', 'n'])
    blob(t, 35, 24.2, 4.6, 2.0, ['m', 'm', 'n'])
    t.stamp(['mm', 'nm', 'n.'], 23, 24)
    t.stamp(['mm', 'mn', '.n'], 39, 24)
  }, 'q')
  part(face, (t) => {
    t.ellipse(32, 10, 11.5, 4.3, (_px, py) => (py < 8.5 ? 'K' : py > 11 ? 'M' : 'L'))
    slab(t, 26, 12, 18, 2, ['L', 'L', 'M']) // brim
  })
  face.set(32, 6, 'M'); face.set(31, 6, 'L'); face.set(33, 6, 'L')
  // --- front rim of the barrel (over the ghost's tail) ---
  const rim = G()
  rim.fill(
    (px, py) => py > T + 0.4 && ((px - 32) / (HW + 0.8)) ** 2 + ((py - T) / 3.7) ** 2 <= 1 && ((px - 32) / (HW - 2)) ** 2 + ((py - T) / 2.5) ** 2 > 1,
    (px) => (px < 36 ? 'y' : 'x'),
  )
  rim.outline('o')

  const eye = ['ppppp', 'peepp', 'peepp', '.ppp.']
  const eyeAng = ['ppppp', 'pEEpp', 'pEEEp', '.ppp.']
  const eyeBlink = ['.....', 'ppppp', '.....']
  const browL = ['.....qqq', '..qqqq..', 'qqq.....'] // slants down to the middle
  const brow = (flip: boolean) => browL.map((r) => (flip ? [...r].reverse().join('') : r))
  const eyes = (e: string[], dy = 0, dyBrow = 0) =>
    frameOf((g) => {
      g.stamp(e, 24, 15 + dy); g.stamp(e, 35, 15 + dy)
      g.stamp(brow(false), 22, 12 + dyBrow); g.stamp(brow(true), 34, 12 + dyBrow)
    })
  const mouthA = frameOf((g) => g.stamp(['..qqqqq..', '.q.....q.'], 28, 28))
  const mouthB = frameOf((g) => g.stamp(['.qqqqqqq.', 'qrrrrrrrq', '.qqqqqqq.'], 27, 27))
  const mouthAng = frameOf((g) => g.stamp(['qqqqqqqqq', 'qwrwrwrwq', 'qrrrrrrrq', '.qqqqqqq.'], 27, 27))

  return {
    palette,
    flush: ['a', 'b', 'c'],
    faceCls: 'bb-float',
    back: [
      { frame: barrel.rows(), cls: 'bb-still' },
      { frame: body.rows(), cls: 'bb-float bb-ghost' },
    ],
    front: [
      { frame: apron.rows(), cls: 'bb-float' },
      { frame: arms.rows(), cls: 'bb-float' },
      { frame: face.rows(), cls: 'bb-float' },
      { frame: candle.rows(), cls: 'bb-float' },
      { frame: flame(false), cls: 'bb-float bb-fa' },
      { frame: flame(true), cls: 'bb-float bb-fb' },
      { frame: rim.rows(), cls: 'bb-still' },
    ],
    eyes: { open: eyes(eye), blink: eyes(eyeBlink, 1), angry: eyes(eyeAng, 0, 1) },
    mouth: { a: mouthA, b: mouthB, angry: mouthAng },
    steam: [[20, 9], [44, 9]],
    rubble: rubblePile(['y', 'x', 'z'], (r) => {
      r.stamp(['.iiiiiii.', 'iJJJJJJJi', '.IIIIIII.'], 22, 55)
      r.stamp(['.mmm.', 'mmmmm', '.nnn.'], 38, 50)
      r.set(25, 54, 'e'); r.set(27, 54, 'e')
    }),
  }
}
