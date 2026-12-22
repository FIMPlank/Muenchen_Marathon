import { useEffect, useMemo, useState } from 'react'
import { Users } from 'lucide-react'
import { useApp } from '../../store/appStore'
import { config } from '../../config'
import { useT } from '../../i18n'
import { distanceM } from '../../lib/geo'

/** Costa Blanca: how far apart the two most distant riders (fresh positions only) are. */
export function GroupSpread() {
  const t = useT()
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const locations = useApp((s) => s.locations)
  const lang = useApp((s) => s.lang)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000)
    return () => clearInterval(id)
  }, [])
  const spread = useMemo(() => {
    const fresh = Object.values(locations).filter((l) => now - new Date(l.updated_at).getTime() < config.staleAfterMs)
    if (fresh.length < 2) return null
    let max = 0
    for (let i = 0; i < fresh.length; i++) for (let j = i + 1; j < fresh.length; j++) max = Math.max(max, distanceM(fresh[i], fresh[j]))
    return max
  }, [locations, now])
  if (!cbc || spread == null) return null
  const km = (spread / 1000).toFixed(1)
  const warn = spread > 1000
  return (
    <div
      data-testid="group-spread"
      data-warn={warn ? '1' : '0'}
      className={`pointer-events-none flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 font-condensed text-[0.72rem] tracking-[0.1em] backdrop-blur-md ${warn ? 'bg-race-500/90 text-white' : 'bg-ink-950/70 text-paper-dim'}`}
    >
      <Users size={13} /> {t('cbcGameSpread', { km: lang === 'de' ? km.replace('.', ',') : km })}
    </div>
  )
}
