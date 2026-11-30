import { useEffect, useState } from 'react'
import { useT, type StringKey } from '../../i18n'
import { FALLBACK_BANNERS, splitList } from './events'

/** occasional banner sweeping across the lower screen (pointer-events none) */
export function BannerSweep() {
  const t = useT()
  const [n, setN] = useState<number | null>(null)
  useEffect(() => {
    let i = 0
    let to: ReturnType<typeof setTimeout>
    const fire = () => {
      setN(i++)
      to = setTimeout(() => setN(null), 7000)
    }
    const first = setTimeout(fire, 8000)
    const id = setInterval(fire, 50_000)
    return () => {
      clearTimeout(first)
      clearTimeout(to)
      clearInterval(id)
    }
  }, [])
  if (n === null) return null
  const list = splitList(t('bierzeltBanners' as StringKey), 'bierzeltBanners', FALLBACK_BANNERS)
  return (
    <div className="bz-banner" key={n} aria-hidden>
      <div>{list[n % list.length]}</div>
    </div>
  )
}
