import { useEffect, useMemo, useState } from 'react'
import { onBz } from './events'

// 10 x 12 pixel people on a Bierbank. Two poses: Maßkrug at the chest / raised high. Colours are mapped per variant.
const DOWN = [
  '.....f....',
  '...HHHH...',
  '..HHHHHH..',
  '...hhhh...',
  '...hhhh...',
  '..ssssss..',
  '.sssPPsss.',
  'wwwsPPsss.',
  'mMMpppppp.',
  'mMMpppppp.',
  '.MM.pppp..',
  '..pppppp..',
]
const UP = [
  'ww...f....',
  'mm.HHHH...',
  'mM.HHHHHH.',
  'hh.hhhh...',
  '.h.hhhh...',
  '.hssssss..',
  '.sssPPsss.',
  '.sssPPsss.',
  '..pppppp..',
  '..pppppp..',
  '..pppppp..',
  '..pppppp..',
]
type V = Record<string, string>
const BASE: V = { w: '#fffaf0', m: '#f6b72a', M: '#b9770e', h: '#f0b98d', f: '#fff' }
const VARIANTS: V[] = [
  { ...BASE, H: '#2f6b3a', s: '#f4f4f4', P: '#8a4b1f', p: '#7a5230' }, // Lederhosen, green Hut
  { ...BASE, H: '#3b4a6b', s: '#e8483c', P: '#2a2a2a', p: '#8a6a3a', f: '#7fcdff' }, // red-checked shirt
  { ...BASE, H: '#5a3a1e', s: '#f4f4f4', P: '#ffffff', p: '#2b7fd0', f: '#ff6b6b' }, // Dirndl, Bavarian blue
  { ...BASE, H: '#e9c46a', s: '#fff3d8', P: '#ffffff', p: '#c4343c', f: '#fff', h: '#f6c9a2' }, // blonde, red Dirndl
  { ...BASE, H: '#2a1a12', s: '#f4f4f4', P: '#f6e7c1', p: '#2f8f5b', f: '#ffd45a', h: '#d9a074' }, // green Dirndl
  { ...BASE, H: '#4a5d3a', s: '#cfe4fb', P: '#6b3d1a', p: '#5a4a38', f: '#fff' },
]

function Sprite({ id, rows, v }: { id: string; rows: string[]; v: V }) {
  return (
    <symbol id={id} viewBox="0 0 10 12">
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={v[c] ?? '#000'} />)))}
    </symbol>
  )
}

/** pixel Bierzelt crowd along the bottom edge: swaying, raising Maßkrüge in sync (bigger raise on events) */
export function BierzeltCrowd() {
  const [jump, setJump] = useState(false)
  const [n, setN] = useState(() => Math.min(60, Math.ceil(window.innerWidth / 26)))
  useEffect(() => {
    const onR = () => setN(Math.min(60, Math.ceil(window.innerWidth / 26)))
    window.addEventListener('resize', onR)
    let to: ReturnType<typeof setTimeout>
    const off = onBz('any', () => {
      setJump(true)
      clearTimeout(to)
      to = setTimeout(() => setJump(false), 2600)
    })
    return () => {
      window.removeEventListener('resize', onR)
      off()
      clearTimeout(to)
    }
  }, [])
  const folks = useMemo(
    () =>
      Array.from({ length: n * 2 }, (_, i) => {
        const back = i % 2 === 1
        return { back, v: (i * 5 + 1 + (i >> 3)) % VARIANTS.length, d: ((i * 37) % 90) / 100, left: ((i >> 1) / Math.max(1, n - 1)) * (back ? 0.97 : 1) }
      }),
    [n],
  )
  return (
    <div className="bz-crowd" data-jump={jump ? '1' : '0'} aria-hidden>
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          {VARIANTS.map((v, k) => (
            <g key={k}>
              <Sprite id={`bz-d${k}`} rows={DOWN} v={v} />
              <Sprite id={`bz-u${k}`} rows={UP} v={v} />
            </g>
          ))}
        </defs>
      </svg>
      {folks.map((f, i) => {
        const w = f.back ? 22 : 28
        return (
          <div key={i} className={`bz-folk${f.back ? ' back' : ''}`} style={{ left: `calc((100% - 28px) * ${f.left.toFixed(4)})`, ['--d' as string]: `${f.d}s` }}>
            <svg className="bz-pose-d" width={w} height={w * 1.2} viewBox="0 0 10 12" shapeRendering="crispEdges">
              <use href={`#bz-d${f.v}`} />
            </svg>
            <svg className="bz-pose-u" width={w} height={w * 1.2} viewBox="0 0 10 12" shapeRendering="crispEdges">
              <use href={`#bz-u${f.v}`} />
            </svg>
          </div>
        )
      })}
      <div className="bz-bank" />
    </div>
  )
}
