import { useEffect, useState } from 'react'
import { useT, type StringKey } from '../../i18n'
import { prefersReducedMotion } from '../ultras/events'
import { brass, onBz, orFallback, type BzEventType } from './events'
import { Mascot } from './Mascot'

const COPY: Record<BzEventType, { key: string; fb: string }> = {
  prost: { key: 'bierzeltProst', fb: 'PROST!!!' },
  joker: { key: 'bierzeltJoker', fb: 'JOKER!' },
  mahlzeit: { key: 'bierzeltMahlzeit', fb: 'MAHLZEIT!' },
}

/** full-screen "PROST!!!" celebration: flash, rays, Maßi, big pixel text, foam drops */
export function BierzeltBurst() {
  const t = useT()
  const [burst, setBurst] = useState<{ id: number; type: BzEventType } | null>(null)
  useEffect(() => {
    let id = 0
    let to: ReturnType<typeof setTimeout>
    const off = onBz('any', (type) => {
      id++
      setBurst({ id, type })
      brass(type)
      clearTimeout(to)
      to = setTimeout(() => setBurst(null), 2500)
    })
    return () => {
      off()
      clearTimeout(to)
    }
  }, [])
  if (!burst) return null
  const reduced = prefersReducedMotion()
  const c = COPY[burst.type]
  return (
    <div className={`bz-burst ${burst.type}`} key={burst.id} role="status" data-testid="bierzelt-burst">
      {!reduced && <div className="bz-burst-flash" aria-hidden />}
      {!reduced && <div className="bz-burst-rays" aria-hidden />}
      {!reduced && (
        <div className="bz-burst-foam" aria-hidden>
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 47) % 100}%`, animationDelay: `${((i * 13) % 9) / 10}s`, width: 6 + ((i * 7) % 5) * 3, height: 6 + ((i * 7) % 5) * 3 }} />
          ))}
        </div>
      )}
      <div className="bz-burst-body" style={reduced ? { animation: 'none' } : undefined}>
        <Mascot size={112} cheer />
        <div className="bz-burst-text">{orFallback(t(c.key as StringKey), c.key, c.fb)}</div>
        <div className="bz-burst-sub">EIN PROSIT!</div>
      </div>
    </div>
  )
}
