import type { Stop } from '../../lib/backend/types'

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface BreweryLook {
  /** sprite scene key */
  scene: 'lion' | 'garden' | 'haus' | 'opera' | 'tower' | 'monk'
  sky: [string, string]
  main: string
  dark: string
  light: string
  accent: string
  rarity: Rarity
  cozy: number
}

/** one look per route position (1..6); wraps for custom stop lists */
const LOOKS: BreweryLook[] = [
  { scene: 'lion', sky: ['#4aa3df', '#8fd0f2'], main: '#f2a33a', dark: '#6b3a12', light: '#ffe08a', accent: '#2f6fd0', rarity: 'rare', cozy: 8 },
  { scene: 'garden', sky: ['#2a7a5a', '#5cc79a'], main: '#3d9a4e', dark: '#173d2a', light: '#f4ead2', accent: '#e8b53a', rarity: 'epic', cozy: 10 },
  { scene: 'haus', sky: ['#7a5cd6', '#c9a6ff'], main: '#e8d9b0', dark: '#3a2a66', light: '#fff5dc', accent: '#d94a6a', rarity: 'rare', cozy: 7 },
  { scene: 'opera', sky: ['#d9568a', '#ffa0b8'], main: '#f1dfc2', dark: '#5a1d3a', light: '#fff0d8', accent: '#3a7bd6', rarity: 'common', cozy: 6 },
  { scene: 'tower', sky: ['#e8962a', '#ffd16a'], main: '#f4d36b', dark: '#6a3a10', light: '#fff2c0', accent: '#d03a3a', rarity: 'epic', cozy: 9 },
  { scene: 'monk', sky: ['#2a1a5a', '#6a3aa8'], main: '#8a5a2a', dark: '#12082e', light: '#ffe08a', accent: '#ffd24a', rarity: 'legendary', cozy: 10 },
]

export const lookFor = (stop: Stop, total: number): BreweryLook =>
  stop.order === total && total > 1 ? LOOKS[5] : LOOKS[(Math.max(1, stop.order) - 1) % 5]

/** 3-letter arcade initials from a display name */
export function initials(name: string): string {
  const words = name
    .normalize('NFKD')
    .replace(/[^\p{L}\s-]/gu, '')
    .split(/[\s-]+/)
    .filter(Boolean)
  let s = ''
  if (words.length >= 3) s = words.slice(0, 3).map((w) => w[0]).join('')
  else if (words.length === 2) s = words[0][0] + words[1].slice(0, 2)
  else s = (words[0] ?? '???').slice(0, 3)
  return s.toUpperCase().padEnd(3, '_')
}

/** consecutive breweries done in route order, counted from the first */
export function comboOf(sorted: Stop[], done: (id: number) => boolean): number {
  let n = 0
  for (const s of sorted) {
    if (done(s.id)) n++
    else break
  }
  return n
}
