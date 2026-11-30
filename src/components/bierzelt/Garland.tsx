import { useEffect, useMemo, useState } from 'react'

const SW = 96
const COLS = ['#ffcf4a', '#fffbe8', '#7fcdff', '#ffb938']

/** festival-tent string lights across the top: pixel bulbs twinkling in gold / white / sky */
export function Garland() {
  const [n, setN] = useState(() => Math.ceil(window.innerWidth / SW) + 1)
  useEffect(() => {
    const onR = () => setN(Math.ceil(window.innerWidth / SW) + 1)
    window.addEventListener('resize', onR)
    return () => window.removeEventListener('resize', onR)
  }, [])
  const wire = useMemo(() => {
    const pts: string[] = []
    for (let x = 0; x <= SW; x += 2) pts.push(`${x},${(3 + 11 * Math.sin((Math.PI * x) / SW) ** 1).toFixed(0)}`)
    return pts.join(' ')
  }, [])
  const y = (x: number) => Math.round(3 + 11 * Math.sin((Math.PI * x) / SW))
  return (
    <div className="bz-garland" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} width={SW} height="30" viewBox={`0 0 ${SW} 30`} shapeRendering="crispEdges">
          <polyline points={wire} fill="none" stroke="#1a1208" strokeWidth="1.5" />
          {[12, 36, 60, 84].map((x, k) => {
            const yy = y(x)
            const c = COLS[(i * 4 + k) % COLS.length]
            return (
              <g key={x} className="bz-bulb" style={{ color: c, animationDelay: `${(((i * 4 + k) * 37) % 20) / 10}s` }}>
                <rect x={x - 1} y={yy + 1} width="3" height="2" fill="#3a2a10" />
                <rect x={x - 2} y={yy + 3} width="5" height="5" fill="currentColor" />
                <rect x={x - 1} y={yy + 8} width="3" height="1" fill="currentColor" />
                <rect x={x - 1} y={yy + 4} width="1" height="1" fill="#fff" />
              </g>
            )
          })}
        </svg>
      ))}
    </div>
  )
}
