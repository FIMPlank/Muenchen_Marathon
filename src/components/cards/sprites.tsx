import type { BreweryLook } from './palette'

type R = [number, number, number, number, string]

/** 48x30 pixel scenes, built from plain rectangles (crisp edges) */
function scene(look: BreweryLook): R[] {
  const { sky, main, dark, light, accent } = look
  const o: R[] = [
    [0, 0, 48, 12, sky[0]],
    [0, 12, 48, 10, sky[1]],
    [0, 22, 48, 8, dark],
  ]
  const star = (x: number, y: number, c = light): R[] => [[x, y, 1, 1, c], [x - 1, y, 3, 1, c], [x, y - 1, 1, 3, c]].map((r) => r as R)
  switch (look.scene) {
    case 'lion':
      o.push(...star(6, 6), ...star(41, 9))
      o.push([14, 6, 20, 18, main], [12, 9, 24, 12, main], [16, 4, 16, 2, main])
      o.push([14, 4, 3, 3, dark], [31, 4, 3, 3, dark]) // ears
      o.push([18, 9, 12, 12, light], [17, 11, 14, 8, light])
      o.push([20, 12, 3, 3, dark], [26, 12, 3, 3, dark], [21, 13, 1, 1, '#fff'], [27, 13, 1, 1, '#fff'])
      o.push([22, 16, 5, 3, dark], [23, 19, 3, 1, dark], [21, 20, 7, 1, dark])
      o.push([0, 22, 48, 1, accent], [4, 25, 6, 3, accent], [38, 25, 6, 3, accent])
      break
    case 'garden':
      o.push(...star(8, 5), ...star(40, 7))
      o.push([21, 14, 6, 12, dark], [19, 22, 10, 2, dark])
      o.push([10, 4, 28, 6, main], [6, 8, 36, 8, main], [12, 15, 24, 3, main], [16, 2, 16, 2, main])
      o.push([14, 7, 4, 3, '#7ad684'], [28, 9, 5, 3, '#7ad684'], [22, 5, 4, 3, '#7ad684'])
      for (let i = 0; i < 6; i++) o.push([5 + i * 7, 17 + (i % 2), 2, 2, accent])
      o.push([2, 17, 9, 8, light], [2, 15, 9, 3, '#fff'], [11, 18, 3, 5, light], [12, 19, 1, 3, dark]) // Maßkrug
      o.push([3, 20, 7, 1, accent], [3, 22, 7, 1, accent])
      o.push([0, 22, 48, 2, '#2a5a3a'], [34, 24, 10, 3, light], [36, 27, 2, 3, light], [41, 27, 2, 3, light])
      break
    case 'haus':
      o.push(...star(7, 6), ...star(43, 5))
      o.push([8, 12, 32, 12, main])
      o.push([8, 10, 32, 2, dark], [12, 8, 24, 2, main], [16, 6, 16, 2, main], [20, 4, 8, 2, main], [22, 2, 4, 2, main])
      o.push([12, 8, 24, 1, dark], [16, 6, 16, 1, dark], [20, 4, 8, 1, dark])
      for (let i = 0; i < 4; i++) o.push([11 + i * 8, 14, 4, 5, dark], [12 + i * 8, 15, 2, 3, light])
      o.push([21, 19, 6, 5, dark], [22, 20, 4, 4, accent])
      for (let i = 0; i < 6; i++) o.push([8 + i * 6, 11, 3, 1, accent])
      o.push([0, 24, 48, 1, accent])
      break
    case 'opera':
      o.push(...star(6, 5), ...star(42, 8))
      o.push([6, 12, 36, 2, light], [8, 10, 32, 2, light], [12, 8, 24, 2, light], [18, 6, 12, 2, light], [22, 4, 4, 2, light])
      o.push([8, 12, 32, 1, dark])
      for (let i = 0; i < 6; i++) o.push([9 + i * 6, 14, 3, 9, main], [9 + i * 6, 14, 1, 9, '#fff'])
      o.push([6, 23, 36, 2, light], [4, 25, 40, 2, main])
      o.push([22, 7, 4, 4, accent], [23, 8, 2, 2, light])
      break
    case 'tower':
      o.push(...star(7, 7), ...star(41, 5))
      o.push([5, 14, 38, 10, main], [5, 12, 38, 2, accent])
      for (let i = 0; i < 6; i++) o.push([7 + i * 6, 16, 3, 5, dark])
      o.push([19, 4, 10, 20, main], [18, 4, 12, 1, dark])
      o.push([20, 1, 8, 3, accent], [22, -1, 4, 2, accent], [23.5, -2, 1, 1, accent])
      o.push([21, 7, 6, 6, '#fff'], [22, 8, 4, 4, dark], [24, 9, 1, 2, light], [24, 10, 2, 1, light])
      o.push([21, 16, 6, 8, dark], [22, 17, 4, 7, accent])
      o.push([7, 8, 1, 4, dark], [8, 8, 4, 2, accent], [36, 8, 1, 4, dark], [37, 8, 4, 2, accent])
      break
    case 'monk':
      for (let i = 0; i < 9; i++) o.push(...star(3 + ((i * 11) % 44), 3 + ((i * 7) % 12), i % 2 ? light : '#fff'))
      o.push([34, 4, 8, 8, accent], [33, 5, 10, 6, accent], [35, 3, 6, 10, accent])
      o.push([0, 20, 48, 10, '#1d0f3f'], [0, 22, 48, 8, '#12082e'])
      o.push([8, 12, 32, 10, '#2c1a5a'], [14, 10, 20, 2, '#2c1a5a'], [18, 8, 12, 2, '#2c1a5a'])
      o.push([20, 12, 8, 12, main], [18, 16, 12, 8, main], [17, 20, 14, 4, main]) // robe
      o.push([22, 6, 4, 6, '#f2d6b0'], [21, 7, 6, 4, '#f2d6b0'], [23, 5, 2, 1, '#f2d6b0']) // head
      o.push([21, 6, 1, 3, dark], [26, 6, 1, 3, dark])
      o.push([22, 10, 4, 1, '#c28a6a'], [20, 16, 8, 1, light])
      o.push([30, 13, 5, 7, light], [30, 12, 5, 2, '#fff'], [35, 14, 2, 4, light], [31, 15, 3, 1, accent]) // Maß
      o.push([4, 24, 6, 2, accent], [38, 25, 6, 2, accent])
      break
  }
  return o
}

export function BrewerySprite({ look, className }: { look: BreweryLook; className?: string }) {
  return (
    <svg viewBox="0 0 48 30" className={className} shapeRendering="crispEdges" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {scene(look).map(([x, y, w, h, c], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={c} />
      ))}
    </svg>
  )
}

/* ───────────── food pickups: 12x12 bitmaps ───────────── */
const FC: Record<string, string> = {
  B: '#c9803c', b: '#7a4220', w: '#fff7e6', Y: '#f6d35a', y: '#c99a2a', R: '#d8453d', r: '#8f2620',
  G: '#58a64a', g: '#2d6a2c', P: '#f0b3a6', p: '#f6e4c4', K: '#2a1c14', S: '#9bbad8', s: '#5f7fa6', O: '#ee8d2c', o: '#b8601a',
}

const FOOD: Record<string, string[]> = {
  brezn: [
    '..bBBbbBBb..', '.bB..bB..Bb.', 'bB.w.bBw..Bb', 'bB...bB...Bb', 'bBb.bBBb.bBb', '.bBBBBBBBBb.',
    '..bBBwBBBb..', '.bBb.bB.bBb.', '.bBb.bB.bBb.', '..bb..bb.bb.',
  ],
  obatzda: [
    '....g.g.....', '...gGgGg....', '..OOOOOOOO..', '.OOyOOOyOOO.', '.OOOOoOOOOO.', '.wOOyOOOOwO.',
    'ssssssssssss', 'SSSSSSSSSSSS', '.sSSSSSSSSs.', '..ssssssss..',
  ],
  weisswurst: [
    '............', '..bppppppb..', '.bpPppppPpb.', '.bppppppppb.', '..bbbbbbbb..', '............',
    '..bppppppb..', '.bpPppppPpb.', '.bppppppppb.', '..bbbbbbbb..', '.yy.........',
  ],
  radi: [
    '..g.gGg.g...', '...gGGgGg...', '....gGg.....', '..wwwwwww...', '.wwwwwwwww..', '.wwwPwwwww..',
    '.wwwwwwwwww.', '..wwwwwwww..', '...wwwww....', '....wwww....', '.....ww.....',
  ],
  fisch: [
    '.........b..', '........b...', '..OOOO..b...', '.OoOOOOObb..', 'OOKOOOOOOOb.', 'OOOOOoOOOOb.',
    '.OOOOOOOOb..', '..oOOOOb.b..', '...bbbbb.b..', '........b...', '.......b....',
  ],
  leberkaes: [
    '............', '..bbbbbbbbb.', '.bBBBBBBBBbb', '.bBBBBBBBBBb', '.PPPPPPPPPPb', 'PPPPpPPPPpPP',
    'PPpPPPPPPPPP', '.PPPPPPPPPP.', '.wwwwwwwwww.', 'wwwwwwwwwwww',
  ],
  hendl: [
    '............', '...bBBBBb...', '..bBBOBBBb..', '.bBBOBBBBBbw', '.bBBBBBBBBw.', '.bBBBBOBBb..',
    '..bBBBBBb...', '...bbBBb....', '..w..bb..w..', '.ww......ww.',
  ],
  spaetzle: [
    '..G..Y.Y....', '.OoOYYyYYO..', '.YyYYYyYYYy.', 'YYyYYYYyYYYY', 'YyYyYYYYyYYy', '.YYYYyYYYYY.',
    'ssssssssssss', 'SSSSSSSSSSSS', '.sSSSSSSSSs.', '..ssssssss..',
  ],
}

export function foodKey(label: string): keyof typeof FOOD {
  const l = label.toLowerCase()
  if (l.includes('brez')) return 'brezn'
  if (l.includes('obatzd')) return 'obatzda'
  if (l.includes('wurst') || l.includes('sausage')) return 'weisswurst'
  if (l.includes('radi')) return 'radi'
  if (l.includes('steckerl') || l.includes('fisch') || l.includes('fish')) return 'fisch'
  if (l.includes('leberk') || l.includes('braten') || l.includes('pork')) return 'leberkaes'
  if (l.includes('hendl') || l.includes('hähn') || l.includes('chicken') || l.includes('hühn')) return 'hendl'
  if (l.includes('spätzle') || l.includes('spaetzle') || l.includes('käse') || l.includes('cheese')) return 'spaetzle'
  return 'brezn'
}

export function FoodIcon({ label, size = 36, className }: { label: string; size?: number; className?: string }) {
  const rows = FOOD[foodKey(label)]
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" className={className} aria-hidden style={{ imageRendering: 'pixelated' }}>
      {rows.flatMap((row, y) =>
        [...row.padEnd(12, '.').slice(0, 12)].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={FC[c] ?? '#fff'} />)),
      )}
    </svg>
  )
}

/** pixel jester hat for the Joker card */
export function JokerIcon({ size = 40 }: { size?: number }) {
  const px: R[] = [
    [1, 7, 2, 2, '#ff4f8b'], [2, 5, 2, 3, '#ff4f8b'], [3, 3, 2, 3, '#ff4f8b'], [4, 1, 2, 2, '#ffd24a'],
    [5, 5, 6, 4, '#7cf2c8'], [7, 3, 3, 3, '#7cf2c8'], [10, 1, 2, 3, '#7cf2c8'], [10, 0, 2, 2, '#ffd24a'],
    [3, 9, 9, 2, '#f4ead2'], [4, 8, 7, 1, '#1a1030'], [13, 7, 2, 2, '#ff4f8b'], [12, 5, 2, 3, '#ff4f8b'],
    [12, 3, 1, 2, '#ff4f8b'], [12, 1, 2, 2, '#ffd24a'],
  ]
  return (
    <svg width={size} height={size} viewBox="0 0 16 12" shapeRendering="crispEdges" aria-hidden>
      {px.map(([x, y, w, h, c], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={c} />
      ))}
    </svg>
  )
}
