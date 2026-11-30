import { useEffect, useMemo, useState } from 'react'
import { onUltra } from './events'

const DOWN = ['..........', '..........', '...hhhh...', '...hhhh...', '...hhhh...', '....hh....', '.bbbbbbbb.', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb']
const UP = ['a........a', 'a........a', 'a..hhhh..a', 'a..hhhh..a', '...hhhh...', '....hh....', '.bbbbbbbb.', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb']
const SCARF = ['ssssssssss', 'a........a', 'a..hhhh..a', 'a..hhhh..a', '...hhhh...', '....hh....', '.bbbbbbbb.', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb']
const BODY = ['#0b2a52', '#1d5fb0', '#5aa0e6', '#f4f9ff', '#1d5fb0']

function Fan({ rows, body, i }: { rows: string[]; body: string; i: number }) {
  return (
    <>
      {rows.flatMap((r, y) =>
        [...r].map((c, x) => {
          if (c === '.') return null
          const fill = c === 'h' ? '#030a18' : c === 'b' ? body : c === 'a' ? '#030a18' : x % 2 === 0 ? '#5aa0e6' : '#f4f9ff'
          return <rect key={`${i}-${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />
        }),
      )}
    </>
  )
}

/** pixel terrace crowd along the bottom edge, bobbing; jumps on goals. */
export function Crowd() {
  const [jump, setJump] = useState(false)
  const [n, setN] = useState(() => Math.min(96, Math.ceil(window.innerWidth / 22)))
  useEffect(() => {
    const onR = () => setN(Math.min(96, Math.ceil(window.innerWidth / 22)))
    window.addEventListener('resize', onR)
    let to: ReturnType<typeof setTimeout>
    const off = onUltra('goal', () => {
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
  const fans = useMemo(
    () =>
      Array.from({ length: n * 2 }, (_, i) => {
        const back = i % 2 === 1
        const k = (i * 7 + 3) % 11
        const rows = k % 5 === 0 ? SCARF : k % 3 === 0 ? UP : DOWN
        return { back, rows, body: BODY[(i * 5 + 1) % BODY.length], d: ((i * 37) % 70) / 100, left: ((i >> 1) / Math.max(1, n - 1)) * (back ? 0.97 : 1) }
      }),
    [n],
  )
  return (
    <div className="lw-crowd" data-jump={jump ? '1' : '0'} aria-hidden>
      {fans.map((f, i) => (
        <svg
          key={i}
          className={`lw-fan${f.back ? ' back' : ''}`}
          style={{ left: `calc((100% - 28px) * ${f.left.toFixed(4)})`, ['--d' as string]: `${f.d}s` }}
          width={f.back ? 22 : 28}
          height={f.back ? 26 : 34}
          viewBox="0 0 10 12"
          shapeRendering="crispEdges"
        >
          <Fan rows={f.rows} body={f.back ? '#0b2a52' : f.body} i={i} />
        </svg>
      ))}
    </div>
  )
}

/** a few waving banners above the crowd */
export function Flags() {
  return (
    <>
      {[
        { l: '7%', t: '60', d: '0s' },
        { l: '47%', t: 'SECHZIG', d: '0.3s' },
        { l: '86%', t: '60', d: '0.6s' },
      ].map((f) => (
        <div key={f.l} className="lw-flag" style={{ left: f.l, ['--d' as string]: f.d }} aria-hidden>
          <i style={f.t.length > 2 ? { width: 78, fontSize: 10 } : undefined}>{f.t}</i>
        </div>
      ))}
    </>
  )
}
