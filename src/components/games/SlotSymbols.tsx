import type { ReactNode } from 'react'
import { PixelRects, PixelSvg, type Palette } from '../sprites/pixel'
import { LionSprite } from '../sprites/LionSprite'
import { SLOT_SYMBOLS, type SlotTheme } from '../../lib/games/core'

/* ───────── Christkindl: crisp vector icons (48×48) ───────── */
const INK = '#2b1a12'
const sw = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

export const XMAS: Record<string, ReactNode> = {
  gluehwein: (
    <>
      <path d="M15 8c-3 3 3 4 0 8M23 6c-3 3 3 4 0 9M31 8c-3 3 3 4 0 8" fill="none" stroke="#b8a48c" strokeWidth="2" strokeLinecap="round" />
      <path d="M33 22h3a5.5 5.5 0 0 1 0 11h-4" fill="none" {...sw} strokeWidth="2.6" />
      <path d="M9 19h25v15a9 9 0 0 1-9 9h-7a9 9 0 0 1-9-9z" fill="#f3eee4" {...sw} />
      <path d="M11.5 22h20v12a6.5 6.5 0 0 1-6.5 6.5h-7A6.5 6.5 0 0 1 11.5 34z" fill="#b01f2e" />
      <path d="M14 25h6" stroke="#ff8a8a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="31" cy="19" r="4.6" fill="#f08a1c" {...sw} strokeWidth="1.6" />
      <path d="M31 14.8v8.4M26.8 19h8.4" stroke="#ffd28a" strokeWidth="1" />
    </>
  ),
  lebkuchen: (
    <>
      <path d="M24 42C8 31 5 22 5 16.5 5 11 9 7.5 14 7.5c4 0 7 2.2 10 6 3-3.8 6-6 10-6 5 0 9 3.5 9 9C43 22 40 31 24 42z" fill="#9a5a2a" {...sw} />
      <path d="M12 18c2-3 5-3 7-1M28 16c2-2 5-2 7 1M13 25c4 3 8 3 11 0 3 3 7 3 11 0" fill="none" stroke="#fff6e6" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="31" r="2" fill="#e23b45" />
      <circle cx="17" cy="30" r="1.5" fill="#f6c552" />
      <circle cx="31" cy="30" r="1.5" fill="#f6c552" />
      <path d="M24 8c0-3 2-4 4-4" fill="none" stroke="#c62a35" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  kugel: (
    <>
      <path d="M24 3v7" {...sw} />
      <rect x="19" y="8" width="10" height="6" rx="1.5" fill="#f6c552" {...sw} />
      <circle cx="24" cy="29" r="15" fill="#c62a35" {...sw} />
      <path d="M10.5 26c8-5 19 3 27-1M10 33c9-5 19 3 28-1" fill="none" stroke="#f6c552" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="17.5" cy="22" rx="3.2" ry="5" transform="rotate(32 17.5 22)" fill="#fff" opacity=".6" />
    </>
  ),
  schneemann: (
    <>
      <circle cx="24" cy="34" r="10.5" fill="#fff" {...sw} />
      <circle cx="24" cy="19" r="8" fill="#fff" {...sw} />
      <rect x="15" y="9.5" width="18" height="3" rx="1" fill="#2b2f3a" {...sw} strokeWidth="1.6" />
      <rect x="18.5" y="2.5" width="11" height="8" rx="1.5" fill="#2b2f3a" {...sw} strokeWidth="1.6" />
      <path d="M24 19.5l9 2-9 1.6z" fill="#f08a1c" {...sw} strokeWidth="1.4" />
      <circle cx="21" cy="17" r="1.3" fill={INK} />
      <circle cx="27.5" cy="17" r="1.3" fill={INK} />
      <path d="M16.5 25.5c5 3 10 3 15 0v4c-5 3-10 3-15 0z" fill="#c62a35" {...sw} strokeWidth="1.6" />
      <circle cx="24" cy="34" r="1.2" fill={INK} />
      <circle cx="24" cy="39" r="1.2" fill={INK} />
    </>
  ),
  rentier: (
    <>
      <path d="M13 21c-5-2-7-7-6-13M13 14c-2-1-4-3-4-6M35 21c5-2 7-7 6-13M35 14c2-1 4-3 4-6M17 17l-4-5M31 17l4-5" fill="none" stroke="#7a4a22" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 21c2-5 8-7 12-7s10 2 12 7c1 4-2 8-5 11-2 3-4 6-7 6s-5-3-7-6c-3-3-6-7-5-11z" fill="#a8693a" {...sw} />
      <circle cx="18.5" cy="23" r="2" fill={INK} />
      <circle cx="29.5" cy="23" r="2" fill={INK} />
      <circle cx="24" cy="33" r="4.6" fill="#d8252f" {...sw} strokeWidth="1.8" />
      <circle cx="22.7" cy="31.8" r="1.2" fill="#fff" opacity=".7" />
    </>
  ),
  glocke: (
    <>
      <path d="M24 5v4" {...sw} />
      <path d="M24 9c-8 0-11 7-11 14 0 5-3 7-5 9h32c-2-2-5-4-5-9 0-7-3-14-11-14z" fill="#f6c552" {...sw} />
      <path d="M17 17c-2 3-3 6-3 9" fill="none" stroke="#fff3c4" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 32h32" {...sw} />
      <circle cx="24" cy="37.5" r="3.6" fill="#e3a72a" {...sw} />
      <path d="M24 8c-5-4-9-2-8 1 .8 2.5 5 2 8-1zM24 8c5-4 9-2 8 1-.8 2.5-5 2-8-1z" fill="#c62a35" {...sw} strokeWidth="1.6" />
    </>
  ),
  stern: (
    <>
      <path d="M24 3.5l6.2 12.8 14 2-10.1 9.9 2.4 14L24 35.5l-12.5 6.7 2.4-14L3.8 18.3l14-2z" fill="#f6c552" {...sw} />
      <path d="M24 3.5l6.2 12.8 14 2-10.1 9.9M24 35.5l-12.5 6.7 2.4-14" fill="none" stroke="#e3a72a" strokeWidth="0" />
      <path d="M24 9l4.4 9.6M13 20l7-1.3" fill="none" stroke="#fff3c4" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  /* JACKPOT: the golden Christkind */
  christkind: (
    <>
      <ellipse cx="24" cy="6" rx="8" ry="2.6" fill="none" stroke="#fff3c4" strokeWidth="2.4" />
      <path d="M22 26C13 25 5 18 3.5 8c6 1 10 3 14 8zM26 26c9-1 17-8 18.5-18-6 1-10 3-14 8z" fill="#fff6e0" {...sw} />
      <path d="M24 22c-8 0-10 10-11 18h22c-1-8-3-18-11-18z" fill="#f6c552" {...sw} />
      <path d="M24 22v18M17 29c2 2 4 3 7 3s5-1 7-3" fill="none" stroke="#b8831c" strokeWidth="1.6" />
      <circle cx="24" cy="15" r="6.5" fill="#ffd9b0" {...sw} />
      <path d="M17.7 14c1-5 4-6 6.3-6s5.3 1 6.3 6c-3-2-9.6-2-12.6 0z" fill="#f6c552" {...sw} strokeWidth="1.6" />
      <circle cx="21.7" cy="15.6" r="1" fill={INK} />
      <circle cx="26.3" cy="15.6" r="1" fill={INK} />
      <path d="M22.4 18.2c1 .8 2.2.8 3.2 0" fill="none" stroke="#b5483a" strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  /* JACKPOT in Krampus-Modus: Krampus-Kopf with golden horns */
  krampus: (
    <>
      <path d="M13 22C4 20 2 10 7 3c1 6 4 9 9 11zM35 22c9-2 11-12 6-19-1 6-4 9-9 11z" fill="#f6c552" {...sw} />
      <path d="M8 6c1 4 3 6 6 7M40 6c-1 4-3 6-6 7" fill="none" stroke="#fff3c4" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10 22c0-7 6-11 14-11s14 4 14 11c0 8-3 13-6 16l-3 6h-10l-3-6c-3-3-6-8-6-16z" fill="#4a1018" {...sw} />
      <path d="M12 24l9 4-1.5-6zM36 24l-9 4 1.5-6z" fill="#ff3d2e" {...sw} strokeWidth="1.4" />
      <path d="M14 20l9 3M34 20l-9 3" stroke="#12080a" strokeWidth="3" strokeLinecap="round" />
      <path d="M17 35h14l-1 5h-12z" fill="#f3eee4" {...sw} strokeWidth="1.4" />
      <path d="M20 37.5v4M24 37.5v5M28 37.5v4" stroke={INK} strokeWidth="1.4" />
      <path d="M21 36c1 5 5 5 6 0v10c-1 0-6 0-6 0z" fill="#d8252f" {...sw} strokeWidth="1.4" />
    </>
  ),
}

/* ───────── München: 16×16 pixel art ───────── */
export const PX: Palette = {
  k: '#1b0f2e', w: '#fff6dc', y: '#ffc21a', Y: '#ffe27a', a: '#f0a30a', o: '#c8781a', b: '#7a4310', B: '#d9953a',
  c: '#f1d9a8', C: '#d8b98a', r: '#e0245e', R: '#a3123e', g: '#3fae4f', G: '#1f7a35', s: '#4cc3ff', d: '#8a5a2e',
  n: '#d8c9a8', e: '#8a8aa0', m: '#c79a1f', p: '#f4a259', h: '#fff0a8', l: '#c8d8e8', t: '#f5ecff',
}
export const PXFRAMES: Record<string, string[]> = {
  mass: [
    '................',
    '..wwwwwwwww.....',
    '.wwtwwwwwwww....',
    '.kwwwwwwwwwk....',
    '.klYaaaaaaak.kkk',
    '.klYaaaaaaak.k.k',
    '.klaaaaaaaak.k.k',
    '.klaaaaaaaak.k.k',
    '.klaaaaaaaak.k.k',
    '.klaaaaaaaak.k.k',
    '.kllaaaaaaak.kk.',
    '.kaaaaaaaaak.kk.',
    '.kaaaaaaaaak....',
    '.kooooooooook...',
    '..kkkkkkkkkk....',
    '................',
  ],
  brezn: [
    '................',
    '..BBBB....BBBB..',
    '.BBwBBB..BBBwBB.',
    '.BbB..BBBB..BbB.',
    '.BbB..BBBB..BbB.',
    '..BbB.BbbB.BbB..',
    '...BbBBbbBBbB...',
    '....BBbBBbBB....',
    '...BBwb..bwBB...',
    '..BBb..BB..bBB..',
    '.BBb...BB...bBB.',
    '.BBb...bb...bBB.',
    '.BBBbbbBBbbbBBB.',
    '..BBwBBBBBBwBB..',
    '................',
    '................',
  ],
  weisswurst: [
    '................',
    '................',
    '.kkkkkkkkkkkk...',
    'kccccccccccccck.',
    'kcwwwccccccccCk.',
    'kcccccccccccCCk.',
    '.kkkkkkkkkkkkk..',
    '...kkkkkkkkkkkk.',
    '..kccccccccccccck',
    '..kccwwwccccccCCk',
    '..kcccccccccCCCk.',
    '...kkkkkkkkkkkk..',
    '.........bbbb....',
    '........bbddbb...',
    '.........bbbb....',
    '................',
  ],
  radi: [
    '....g.gg.g......',
    '...gGggGgGg.....',
    '....gGgGgg......',
    '.....gGGg.......',
    '....kkkkkk......',
    '...kwwwwwwk.....',
    '..kwwtwwwwwk....',
    '..kwweeeewwk....',
    '..kweewwweek....',
    '..kwwwweeewk....',
    '...kweeeewwk....',
    '...kwwwwweek....',
    '....kwwweek.....',
    '.....kwwek......',
    '......kek.......',
    '.......k........',
  ],
  lederhosn: [
    '................',
    '...gg......gg...',
    '...gg......gg...',
    '..kggkkkkkkggk..',
    '..kdgyyyyyygdk..',
    '..kddgyyyygddk..',
    '..kdddggggdddk..',
    '..kddddddddddk..',
    '..kddddddddddk..',
    '..kdddkkkkdddk..',
    '..kddk....kddk..',
    '..kddk....kddk..',
    '..kbbk....kbbk..',
    '..kkkk....kkkk..',
    '................',
    '................',
  ],
  gamsbart: [
    '..........nn....',
    '.........nwwn...',
    '........nwnwnn..',
    '.......nnwnwwn..',
    '......nnwnnnn...',
    '.....kGGGGGGk...',
    '....kGGGGGGGGk..',
    '....kGGGGGGGGk..',
    '....kmmmmmmmmk..',
    '....kGGGGGGGGk..',
    '..kkkkkkkkkkkkkk',
    '.kGGGGGGGGGGGGGk',
    '..kkkkkkkkkkkkk.',
    '................',
    '................',
    '................',
  ],
  obatzda: [
    '................',
    '....g..r.g......',
    '...pppPpppp.....',
    '..pppoppoppp....',
    '.kppoppppopppk..',
    '.kpppppgppppk...',
    '.kkkkkkkkkkkkk..',
    '.klllllllllllk..',
    '.kwsswsswsswwk..',
    '.kwwwwwwwwwwwk..',
    '..kwwwwwwwwwk...',
    '..klwwwwwwwlk...',
    '...kkkkkkkkk....',
    '................',
    '................',
    '................',
  ],
  goldmass: [
    '.....h....h.....',
    '..h.wwwwwwwww.h.',
    '.wwwwwwwwwwwww..',
    '.kwwtwwwwwwwk...',
    '.kmYhYyyyyymk.kk',
    '.kmYhyyyyyymk.mk',
    '.kmYyyyyyyymk.mk',
    '.kmYyyyyyyymk.mk',
    '.kmYyyyyyyymk.mk',
    '.kmYyyyyyyymk.mk',
    '.kmmyyyyyyymk.kk',
    '.kmyyyyyyyymk.kk',
    '.kmyyyyyyyymk...',
    '.kmmmmmmmmmmk...',
    '..kkkkkkkkkkk...',
    '.h.....h....h...',
  ],
}
/** One symbol, filling its container (use inside a square cell). */
export function SlotSymbol({ theme, index, className = '' }: { theme: SlotTheme; index: number; className?: string }) {
  const name = SLOT_SYMBOLS[theme][index]
  if (name === 'loewe') {
    return (
      <span className={`sl-sym sl-sym-lion ${className}`}>
        <LionSprite mood="celebrate" size={96} className="sl-lion" />
      </span>
    )
  }
  if (theme === 'muenchen' || theme === 'loewen') {
    const rows = PXFRAMES[name]
    return (
      <span className={`sl-sym ${className}`} data-name={name}>
        <PixelSvg w={16} h={16} className="sl-px">
          <PixelRects frame={rows} palette={PX} />
        </PixelSvg>
      </span>
    )
  }
  return (
    <span className={`sl-sym ${className}`} data-name={name}>
      <svg viewBox="0 0 48 48" className="sl-vec" aria-hidden>
        {XMAS[name]}
      </svg>
    </span>
  )
}
