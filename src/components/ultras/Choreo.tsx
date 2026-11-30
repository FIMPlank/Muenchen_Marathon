import { useEffect, useState } from 'react'
import { useT } from '../../i18n'

const KEYS = ['ultrasChoreo1', 'ultrasChoreo2', 'ultrasChoreo3'] as const

/** occasional "Choreo" banner sweeping across the lower screen (pointer-events none) */
export function Choreo() {
  const t = useT()
  const [n, setN] = useState<number | null>(null)
  useEffect(() => {
    let i = 0
    let to: ReturnType<typeof setTimeout>
    const fire = () => {
      setN(i++)
      to = setTimeout(() => setN(null), 6800)
    }
    const first = setTimeout(fire, 9000)
    const id = setInterval(fire, 55_000)
    return () => {
      clearTimeout(first)
      clearTimeout(to)
      clearInterval(id)
    }
  }, [])
  if (n === null) return null
  return (
    <div className="lw-choreo" key={n} aria-hidden>
      <div>{t(KEYS[n % KEYS.length])}</div>
    </div>
  )
}
