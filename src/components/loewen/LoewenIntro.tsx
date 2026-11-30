import { useEffect, useRef, useState } from 'react'
import { useApp } from '../../store/appStore'
import { useT } from '../../i18n'
import { drum, emitUltra, prefersReducedMotion } from '../ultras/events'
import { PixelLion } from '../ultras/PixelLion'

const KEY = 'cmm.loewenIntroSeen'
/** floodlight switch-on times (s) */
const LAMPS = [0.35, 0.95, 1.55, 2.15]

/** Full-screen kick-off: floodlights switch on one by one, smoke, drum hits, "ANPFIFF" then "DIE LÖWEN SIND LOS". Tap to skip. */
export function LoewenIntro() {
  const t = useT()
  const active = useApp((s) => s.krampusActive && s.edition === 'muenchen')
  const [show, setShow] = useState(false)
  const [stage, setStage] = useState<0 | 1 | 2>(0)
  const [hit, setHit] = useState(0)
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
      const reduced = prefersReducedMotion()
      setShow(true)
      setStage(reduced ? 2 : 0)
      drum('intro')
      try {
        sessionStorage.setItem(KEY, day)
      } catch {
        /* ignore */
      }
      const timers: ReturnType<typeof setTimeout>[] = []
      if (!reduced) {
        LAMPS.forEach((s) => timers.push(setTimeout(() => setHit((h) => h + 1), s * 1000)))
        timers.push(setTimeout(() => (setStage(1), setHit((h) => h + 1)), 2900))
        timers.push(setTimeout(() => (setStage(2), setHit((h) => h + 1), emitUltra('roar')), 4300))
      }
      timers.push(setTimeout(() => setShow(false), reduced ? 4200 : 8200))
      prev.current = active
      return () => timers.forEach(clearTimeout)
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
    <div className="lw-intro" onClick={() => setShow(false)} role="alertdialog" aria-label={t('ultrasIntroTitle')} data-testid="loewen-intro">
      <div className="lw-intro-sky" aria-hidden />
      {LAMPS.map((on, i) => (
        <div key={i} className="lw-lamp" style={{ left: `${i * 25 + 1.5}%`, ['--on' as string]: `${on}s` }} aria-hidden>
          <div className="lw-lamp-beam" />
          <div className="lw-lamp-panel" />
        </div>
      ))}
      {[10, 50, 85].map((l, i) => (
        <div key={l} className="lw-smoke" style={{ left: `${l - 30}%`, background: i === 1 ? 'rgba(226,242,255,0.7)' : 'rgba(90,160,230,0.75)', ['--on' as string]: `${0.6 + i * 0.5}s` }} aria-hidden />
      ))}
      <div className="lw-drum" key={hit} data-hit={hit ? '1' : '0'} aria-hidden />
      <div className="lw-scarf-h absolute inset-x-0 top-0 h-3" aria-hidden />
      <div className="lw-scarf-h absolute inset-x-0 bottom-0 h-3" aria-hidden />
      <div className="relative z-[2] flex flex-col items-center px-6">
        {stage === 0 && <PixelLion size={72} className="opacity-60" />}
        {stage === 1 && (
          <h1 key="a" className="lw-intro-title anpfiff">
            {t('ultrasAnpfiff')}
          </h1>
        )}
        {stage === 2 && (
          <>
            <div className="lw-intro-kicker">{t('loewenIntroKicker')}</div>
            <PixelLion size={96} roaring className="mb-4" />
            <h1 key="b" className="lw-intro-title los">
              {t('ultrasIntroTitle')}
            </h1>
            <p className="lw-intro-lead">{t('loewenIntroLead')}</p>
            <button className="btn-primary mt-7" onClick={() => setShow(false)}>
              {t('loewenIntroDismiss')}
            </button>
          </>
        )}
      </div>
      <div className="lw-intro-skip" aria-hidden>
        {t('ultrasSkip')}
      </div>
    </div>
  )
}
