import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { onUltra, prefersReducedMotion } from './events'
import { PixelLion } from './PixelLion'

const KEYS = ['ultrasChant1', 'ultrasChant2', 'ultrasChant3', 'ultrasChant4', 'ultrasChant5', 'ultrasChant6', 'ultrasChant7'] as const

/** stadium LED board under the header: amber/blue dot-matrix marquee of chants, with the little roaring lion */
export function ChantTicker() {
  const t = useT()
  const me = useApp((s) => s.me)
  const online = useApp((s) => s.online)
  const [roar, setRoar] = useState(false)
  const [i, setI] = useState(0)
  const reduced = prefersReducedMotion()
  useEffect(() => {
    let to: ReturnType<typeof setTimeout>
    const doRoar = (ms: number) => {
      setRoar(true)
      clearTimeout(to)
      to = setTimeout(() => setRoar(false), ms)
    }
    const off = onUltra('roar', () => doRoar(1400))
    const off2 = onUltra('goal', () => doRoar(2600))
    const id = setInterval(() => doRoar(1200), 24_000)
    const id2 = reduced ? setInterval(() => setI((v) => (v + 1) % KEYS.length), 5000) : 0
    return () => {
      off()
      off2()
      clearInterval(id)
      if (id2) clearInterval(id2)
      clearTimeout(to)
    }
  }, [reduced])
  if (!me || !online) return null
  const chants = KEYS.map((k) => t(k))
  return createPortal(
    <div className="lw-ticker" role="marquee" aria-label={t('ultrasTicker')} data-testid="chant-ticker">
      <div className="lw-ticker-lion">
        <PixelLion size={22} roaring={roar} />
      </div>
      <div className="lw-ticker-track">
        {reduced ? (
          <div className="lw-ticker-static">{chants[i]}</div>
        ) : (
          <div className="lw-ticker-run" style={{ ['--lw-dur' as string]: `${chants.join('').length * 0.62}s` }}>
            {[...chants, ...chants].map((c, k) => (
              <span key={k}>{c} {'✦'}</span>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
