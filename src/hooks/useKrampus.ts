import { useEffect } from 'react'
import { useApp } from '../store/appStore'
import { isKrampusHour } from '../lib/krampus'

/** derives Krampus-Modus (manual on/off or auto 21–05 h), re-checked every minute; sets <html data-krampus> */
export function useKrampus() {
  const mode = useApp((s) => s.krampusMode)
  const setActive = useApp((s) => s.setKrampusActive)
  useEffect(() => {
    const apply = () => {
      const on = mode === 'on' || (mode === 'auto' && isKrampusHour())
      document.documentElement.dataset.krampus = on ? '1' : ''
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#0b0303' : '#0a0d13')
      setActive(on)
    }
    apply()
    const id = setInterval(apply, 60_000)
    return () => clearInterval(id)
  }, [mode, setActive])
}
