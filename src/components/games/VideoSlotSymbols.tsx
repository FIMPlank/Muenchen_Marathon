import type { ReactNode } from 'react'
import { PixelRects, PixelSvg, type Palette } from '../sprites/pixel'
import { LionSprite } from '../sprites/LionSprite'
import { PX, PXFRAMES, XMAS } from './SlotSymbols'
import { VS_SPECIAL, type SlotTheme } from '../../lib/games/core'

/** symbol ids: 0–4 low (10, B, D, K, A), 5–8 high, 9 special */
const HIGH_NAMES: Record<SlotTheme, string[]> = {
  christkindl: ['lebkuchen', 'kugel', 'rentier', 'christkind'],
  krampus: ['lebkuchen', 'kugel', 'rentier', 'krampus'],
  muenchen: ['brezn', 'weisswurst', 'lederhosn', 'mass'],
  loewen: ['brezn', 'weisswurst', 'lederhosn', 'loewe'],
}
export const LOW_LABELS = ['10', 'B', 'D', 'K', 'A']
export const vsName = (theme: SlotTheme, sym: number) => (sym < 5 ? LOW_LABELS[sym] : sym === VS_SPECIAL ? 'special' : HIGH_NAMES[theme][sym - 5])

/* ───────── pixel glyphs (3×5) ───────── */
const G: Record<string, string[]> = {
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
}
function stamp(rows: string[][], text: string, x0: number, y0: number, scale: number, ch: string, gap = 1) {
  let x = x0
  for (const c of text) {
    const g = G[c]
    g.forEach((row, gy) =>
      [...row].forEach((v, gx) => {
        if (v !== '#') return
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) rows[y0 + gy * scale + dy][x + gx * scale + dx] = ch
      }),
    )
    x += 3 * scale + gap
  }
}
const toFrame = (rows: string[][]) => rows.map((r) => r.join(''))

function cardFrame(label: string): string[] {
  const W = 20
  const rows: string[][] = Array.from({ length: W }, (_, y) => Array.from({ length: W }, (_, x): string => (x === 0 || y === 0 || x === W - 1 || y === W - 1 ? 'k' : 'w')))
  for (const [x, y] of [[0, 0], [W - 1, 0], [0, W - 1], [W - 1, W - 1]]) rows[y][x] = '.'
  for (const [x, y] of [[1, 1], [W - 2, 1], [1, W - 2], [W - 2, W - 2]]) rows[y][x] = 'k'
  if (label.length === 2) stamp(rows, label, 3, 5, 2, 'L', 2)
  else stamp(rows, label, 5, 2, 3, 'L')
  return toFrame(rows)
}
const CARD_COLORS = ['#2f8f4e', '#2f6fd0', '#d8252f', '#7a3fb0', '#d9791a']
const CARD_FRAMES = LOW_LABELS.map((l) => cardFrame(l))
const cardPalette = (i: number): Palette => ({ k: '#1b0f2e', w: '#fff6dc', L: CARD_COLORS[i] })

/** the glowing 1516 scroll (21×20) */
const SCROLL: string[] = (() => {
  const W = 21
  const H = 20
  const r = Array.from({ length: H }, () => Array.from({ length: W }, () => '.'))
  const fill = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) r[y][x] = c
  }
  fill(2, 3, 18, 16, 'k')
  fill(3, 3, 17, 16, 'p')
  fill(3, 3, 17, 3, 'q')
  fill(3, 16, 17, 16, 'q')
  // rods
  fill(0, 1, 20, 3, 'k')
  fill(1, 2, 19, 2, 'Y')
  fill(0, 16, 20, 18, 'k')
  fill(1, 17, 19, 17, 'Y')
  fill(0, 2, 0, 2, 'k')
  // ink lines + digits
  fill(4, 5, 16, 5, 'i')
  fill(4, 14, 16, 14, 'i')
  stamp(r, '1516', 3, 7, 1, 'R')
  // wax seal
  fill(16, 15, 18, 19, 'r')
  fill(17, 16, 17, 16, 'h')
  return r.map((row) => row.join(''))
})()
const SCROLL_PAL: Palette = { k: '#1b0f2e', p: '#f1d9a8', q: '#d8b98a', Y: '#ffc21a', R: '#a3123e', i: '#b8975f', r: '#e0245e', h: '#ffd0e0' }

/* ───────── vector specials (48×48) ───────── */
const INK = '#2b1a12'
const sw = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const WISH: ReactNode = (
  <>
    <path d="M10 6h24a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#fff6dc" {...sw} />
    <path d="M10 10h28" stroke="#c62a35" strokeWidth="5" />
    <path d="M16 18h16M16 24h12M16 30h16M16 36h9" stroke="#8a6a3a" strokeWidth="2" strokeLinecap="round" />
    <path d="M30 28l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z" fill="#f6c552" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
    <circle cx="11" cy="8" r="3.4" fill="#2f8f4e" {...sw} strokeWidth="1.4" />
    <circle cx="9" cy="10.5" r="1.8" fill="#d8252f" />
    <path d="M38 40c4 0 7-3 7-7" fill="none" stroke="#f6c552" strokeWidth="2" strokeLinecap="round" />
  </>
)
const SIN_BOOK: ReactNode = (
  <>
    <path d="M7 8h30a3 3 0 0 1 3 3v29a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill="#4a0a10" {...sw} />
    <path d="M12 8v35" stroke="#12080a" strokeWidth="3" />
    <path d="M14 12h22v26H14z" fill="none" stroke="#ff3d2e" strokeWidth="1.6" />
    <path d="M25 17c-4 2-5 6-3 9-2-1-3-3-3-5-3 4-1 10 4 12 6 1 9-4 7-9-1 2-2 3-4 3 2-3 1-7-1-10z" fill="#ff7a2e" stroke="#ffd9b0" strokeWidth="1" strokeLinejoin="round" />
    <path d="M14 36h22" stroke="#f6c552" strokeWidth="2" />
    <circle cx="36" cy="40" r="3" fill="#8a1118" stroke="#f6c552" strokeWidth="1.4" />
  </>
)

function CardVec({ i, theme }: { i: number; theme: SlotTheme }) {
  const kr = theme === 'krampus'
  const fg = kr ? ['#ff6a3d', '#ff3d2e', '#f6c552', '#ff8a8a', '#ffd9b0'][i] : ['#2f8f4e', '#2f6fd0', '#c62a35', '#8a5ac0', '#d9791a'][i]
  const bg = kr ? '#1d0a0b' : '#fff6e6'
  const edge = kr ? '#8a1118' : '#b08a3a'
  const label = LOW_LABELS[i]
  return (
    <svg viewBox="0 0 48 48" className="sl-vec" aria-hidden>
      <rect x="6" y="3" width="36" height="42" rx="6" fill={bg} stroke={edge} strokeWidth="2.4" />
      <rect x="9.5" y="6.5" width="29" height="35" rx="4" fill="none" stroke={fg} strokeWidth="1" opacity=".5" />
      <text x="24" y="33" textAnchor="middle" fontSize={label.length > 1 ? 21 : 27} fontWeight="900" fontFamily="Archivo, Impact, sans-serif" fill={fg} stroke={kr ? '#000' : '#fff'} strokeWidth="0.6" paintOrder="stroke">
        {label}
      </text>
      <path d="M13 11l2 2.4M35 11l-2 2.4" stroke={fg} strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}

/** One video-slot symbol, filling its (square) container. */
export function VsSymbol({ theme, sym, className = '' }: { theme: SlotTheme; sym: number; className?: string }) {
  const pixel = theme === 'muenchen' || theme === 'loewen'
  const name = vsName(theme, sym)
  if (sym === VS_SPECIAL) {
    return (
      <span className={`vs-sym vs-special ${className}`} data-name="special">
        {pixel ? (
          <PixelSvg w={21} h={20} className="sl-px">
            <PixelRects frame={SCROLL} palette={SCROLL_PAL} />
          </PixelSvg>
        ) : (
          <svg viewBox="0 0 48 48" className="sl-vec" aria-hidden>
            {theme === 'krampus' ? SIN_BOOK : WISH}
          </svg>
        )}
      </span>
    )
  }
  if (sym < 5) {
    return (
      <span className={`vs-sym ${className}`} data-name={name}>
        {pixel ? (
          <PixelSvg w={20} h={20} className="sl-px">
            <PixelRects frame={CARD_FRAMES[sym]} palette={cardPalette(sym)} />
          </PixelSvg>
        ) : (
          <CardVec i={sym} theme={theme} />
        )}
      </span>
    )
  }
  if (name === 'loewe') {
    return (
      <span className={`vs-sym vs-lion ${className}`} data-name={name}>
        <LionSprite mood="celebrate" size={96} className="sl-lion" />
      </span>
    )
  }
  if (pixel) {
    return (
      <span className={`vs-sym ${className}`} data-name={name}>
        <PixelSvg w={16} h={16} className="sl-px">
          <PixelRects frame={PXFRAMES[name]} palette={PX} />
        </PixelSvg>
      </span>
    )
  }
  return (
    <span className={`vs-sym ${className}`} data-name={name}>
      <svg viewBox="0 0 48 48" className="sl-vec" aria-hidden>
        {XMAS[name]}
      </svg>
    </span>
  )
}
