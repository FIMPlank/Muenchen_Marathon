import { useEffect, useRef, useState } from 'react'
import { useApp } from '../../store/appStore'
import { useT } from '../../i18n'
import { Mark } from '../brand/Wordmark'

const KEY = 'cmm.krampusIntroSeen'

/** Full-screen "DER KRAMPUS IST DA" title card, once per activation (per day). */
export function KrampusIntro() {
  const t = useT()
  const active = useApp((s) => s.krampusActive && s.edition === 'christkindl')
  const [show, setShow] = useState(false)
  const prev = useRef(false)
  useEffect(() => {
    const day = new Date().toDateString()
    let seen: string | null = null
    try {
      seen = sessionStorage.getItem(KEY)
    } catch {
      /* ignore */
    }
    if (active && !prev.current && seen !== day) {
      setShow(true)
      navigator.vibrate?.([220, 90, 220, 90, 500])
      try {
        sessionStorage.setItem(KEY, day)
      } catch {
        /* ignore */
      }
      const id = setTimeout(() => setShow(false), 4200)
      prev.current = active
      return () => clearTimeout(id)
    }
    if (!active) {
      try {
        sessionStorage.removeItem(KEY) // next activation shows the card again
      } catch {
        /* ignore */
      }
    }
    prev.current = active
  }, [active])

  if (!show) return null
  return (
    <div
      className="krampus-intro fixed inset-0 z-[2500] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-8 text-center"
      onClick={() => setShow(false)}
      role="alertdialog"
      aria-label={t('krampusIntroTitle')}
      data-testid="krampus-intro"
    >
      <div className="krampus-flash pointer-events-none absolute inset-0" aria-hidden />
      <div className="chain-strip absolute inset-x-0 top-0 h-5" aria-hidden />
      <div className="chain-strip absolute inset-x-0 bottom-0 h-5" aria-hidden />
      <div className="krampus-shake relative flex flex-col items-center">
        <Mark size={108} />
        <div className="eyebrow mt-8 !text-race-400">{t('krampusIntroKicker')}</div>
        <h1 className="mt-4 font-display text-[clamp(3rem,13vw,8rem)] text-paper [text-shadow:0_0_40px_rgba(255,40,20,.55)]">{t('krampusIntroTitle')}</h1>
        <p className="mt-5 max-w-md font-serif text-[1.35rem] leading-snug text-paper-dim">{t('krampusIntroLead')}</p>
        <button className="btn-primary mt-9" onClick={() => setShow(false)}>
          {t('krampusIntroDismiss')}
        </button>
      </div>
    </div>
  )
}
