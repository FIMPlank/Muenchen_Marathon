import { useEffect } from 'react'
import { useApp } from '../store/appStore'
import { isKrampusHour } from '../lib/krampus'
import { BASE_THEME_COLOR } from './useEdition'

/**
 * derives the special mode (manual on/off or auto 21–05 h), re-checked every minute.
 * christkindl → Krampus-Modus (<html data-krampus>), münchen → Löwen-Modus (<html data-loewen>).
 * Both share store.krampusMode / krampusActive.
 */
export function useKrampus() {
  const mode = useApp((s) => s.krampusMode)
  const edition = useApp((s) => s.edition)
  const setActive = useApp((s) => s.setKrampusActive)
  useEffect(() => {
    const apply = () => {
      const on = edition !== 'costablanca' && (mode === 'on' || (mode === 'auto' && isKrampusHour()))
      const root = document.documentElement
      const muc = edition === 'muenchen'
      root.dataset.krampus = on && edition === 'christkindl' ? '1' : ''
      root.dataset.loewen = on && muc ? '1' : ''
      const color = on ? (muc ? '#eaf3fd' : '#0b0303') : BASE_THEME_COLOR[edition]
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
      setActive(on)
    }
    apply()
    const id = setInterval(apply, 60_000)
    return () => clearInterval(id)
  }, [mode, edition, setActive])
}
