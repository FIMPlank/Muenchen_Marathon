import { useEffect, useRef, useState } from 'react'
import { useApp } from '../../store/appStore'
import { useT } from '../../i18n'
import { Mark } from '../brand/Wordmark'

const KEY = 'cmm.loewenIntroSeen'

/** Full-screen "DIE LÖWEN SIND LOS" title card, once per activation (per day). Calm entrance, no shaking. */
export function LoewenIntro() {
  const t = useT()
  const active = useApp((s) => s.krampusActive && s.edition === 'muenchen')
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
      navigator.vibrate?.([120, 60, 120])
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
      className="loewen-intro fixed inset-0 z-[2500] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-6 text-center"
      onClick={() => setShow(false)}
      role="alertdialog"
      aria-label={t('loewenIntroTitle')}
      data-testid="loewen-intro"
    >
      <div className="loewen-scarf absolute inset-x-0 top-0 h-5" aria-hidden />
      <div className="loewen-scarf absolute inset-x-0 bottom-0 h-5" aria-hidden />
      <div className="loewen-pop relative flex flex-col items-center">
        <Mark size={120} />
        <div className="eyebrow mt-8 !text-race-500">{t('loewenIntroKicker')}</div>
        <h1 className="mt-4 font-display text-[clamp(2.8rem,12vw,7.5rem)] text-paper [text-shadow:0_3px_0_#fff]">{t('loewenIntroTitle')}</h1>
        <p className="mt-5 max-w-md font-serif text-[1.35rem] leading-snug text-paper-dim">{t('loewenIntroLead')}</p>
        <button className="btn-primary mt-9" onClick={() => setShow(false)}>
          {t('loewenIntroDismiss')}
        </button>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-9 overflow-hidden whitespace-nowrap font-display text-[1.1rem] tracking-[0.1em] text-paper/20" aria-hidden>
        <div className="loewen-chant inline-block">{'SECHZIG \u2022 '.repeat(40)}</div>
      </div>
    </div>
  )
}
