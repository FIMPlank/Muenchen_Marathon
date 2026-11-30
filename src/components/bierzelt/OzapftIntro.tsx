import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../../store/appStore'
import { useT, type StringKey } from '../../i18n'
import { prefersReducedMotion } from '../ultras/events'
import { brass, orFallback } from './events'
import { Mascot } from './Mascot'

const KEY = 'cmm.ozapftSeen'

/** pixel keg (side view) with iron hoops + brass tap on the right, in a 64 x 56 grid */
function Keg() {
  const rects = useMemo(() => {
    const out: { x: number; y: number; w: number; h: number; f: string }[] = []
    const cx = 22
    for (let y = 8; y < 46; y++) {
      const half = 14 + Math.round(4 * Math.sin((Math.PI * (y - 8)) / 37))
      for (let x = cx - half; x < cx + half; x++) {
        const hoop = [11, 12, 19, 20, 33, 34, 41, 42].includes(y)
        const stave = (x - cx + 40) % 4 === 0
        out.push({ x, y, w: 1, h: 1, f: hoop ? '#3a3f4a' : stave ? '#8a5428' : (x + y) % 7 === 0 ? '#b97a3c' : '#a8682f' })
      }
    }
    return out
  }, [])
  return (
    <>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width="1" height="1" fill={r.f} />
      ))}
      {/* top + bottom rim shadow */}
      <rect x="9" y="7" width="26" height="1" fill="#6b3d1a" />
      <rect x="9" y="46" width="26" height="1" fill="#4a2a0e" />
      {/* tap */}
      <rect x="38" y="21" width="8" height="3" fill="#e0a52a" />
      <rect x="38" y="21" width="8" height="1" fill="#ffe08a" />
      <rect x="44" y="24" width="3" height="3" fill="#b9770e" />
      <rect x="40" y="17" width="2" height="4" fill="#e0a52a" />
      <rect x="38" y="16" width="6" height="2" fill="#c8362f" />
    </>
  )
}

/** "O'ZAPFT IS!" – full-screen keg tapping: hammer knocks, beer gushes into a Maß, title slams. Tap to skip. Once per session. */
export function OzapftIntro() {
  const t = useT()
  const active = useApp((s) => s.edition === 'muenchen' && !s.krampusActive && !!s.me)
  const muc = useApp((s) => s.edition === 'muenchen')
  const [show, setShow] = useState(false)
  const [hit, setHit] = useState(0)
  const [stage, setStage] = useState<0 | 1>(0)
  const fired = useRef(false)

  useEffect(() => {
    if (!muc) {
      fired.current = false // next switch into München shows the card again
      try {
        sessionStorage.removeItem(KEY)
      } catch {
        /* ignore */
      }
      return
    }
    if (!active || fired.current) return
    let seen: string | null = null
    try {
      seen = sessionStorage.getItem(KEY)
    } catch {
      /* ignore */
    }
    fired.current = true
    if (seen) return
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      /* ignore */
    }
    const reduced = prefersReducedMotion()
    setShow(true)
    setStage(reduced ? 1 : 0)
    brass('intro')
    const timers: ReturnType<typeof setTimeout>[] = []
    if (!reduced) {
      ;[900, 1250, 1600].forEach((ms) => timers.push(setTimeout(() => setHit((h) => h + 1), ms)))
      timers.push(setTimeout(() => (setStage(1), setHit((h) => h + 1)), 2100))
    }
    timers.push(setTimeout(() => setShow(false), reduced ? 4200 : 7600))
    return () => timers.forEach(clearTimeout)
  }, [active, muc])

  if (!show) return null
  const title = orFallback(t('bierzeltIntroTitle' as StringKey), 'bierzeltIntroTitle', "O'ZAPFT IS!")
  const lead = orFallback(t('bierzeltIntroLead' as StringKey), 'bierzeltIntroLead', 'Der erste Schlag, der erste Schluck. Auf geht’s!')
  const skip = orFallback(t('bierzeltIntroSkip' as StringKey), 'bierzeltIntroSkip', 'TIPPEN ZUM ÜBERSPRINGEN')
  return (
    <div className="bz-intro" data-stage={stage} onClick={() => setShow(false)} role="alertdialog" aria-label={title} data-testid="ozapft-intro">
      <div className="bz-intro-sky" aria-hidden />
      <div className="bz-intro-lights" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${3 + i * 7.4}%`, animationDelay: `${(i * 0.23) % 1.6}s`, color: ['#ffcf4a', '#fffbe8', '#7fcdff'][i % 3] }} />
        ))}
      </div>
      <div className="bz-drum" data-hit={hit % 2 ? '1' : '2'} key={hit} aria-hidden />
      <div className="bz-intro-stage" aria-hidden>
        <svg viewBox="0 0 64 56" shapeRendering="crispEdges" className="bz-keg-svg">
          <Keg />
          {/* mug under the tap */}
          <g className="bz-mug">
            <rect x="44" y="40" width="12" height="14" fill="#fff7e0" opacity="0.18" />
            <rect className="bz-mug-fill" x="45" y="41" width="10" height="12" fill="#f6b72a" />
            <rect className="bz-mug-foam" x="44" y="38" width="12" height="3" fill="#fffaf0" />
            <rect x="43" y="40" width="1" height="14" fill="#fff7e0" />
            <rect x="56" y="40" width="1" height="14" fill="#fff7e0" />
            <rect x="43" y="54" width="14" height="1" fill="#fff7e0" />
            <rect x="57" y="43" width="3" height="1" fill="#fff7e0" />
            <rect x="59" y="44" width="1" height="6" fill="#fff7e0" />
            <rect x="57" y="50" width="3" height="1" fill="#fff7e0" />
          </g>
          <rect className="bz-stream" x="45" y="27" width="3" height="26" fill="#f6b72a" />
          {/* hammer: pivot at the hand */}
          <g transform="translate(56 32)">
            <g className="bz-hammer">
              <rect x="-1" y="-17" width="3" height="17" fill="#8a5428" />
              <rect x="-6" y="-23" width="13" height="7" fill="#5a3a1e" />
              <rect x="-6" y="-23" width="13" height="1" fill="#8a5a30" />
            </g>
          </g>
        </svg>
        <div className="bz-intro-mascot">
          <Mascot size={52} cheer={stage === 1} />
        </div>
      </div>
      <div className="bz-intro-text">
        {stage === 1 ? (
          <>
            <div className="bz-intro-title" key="t">{title}</div>
            <div className="bz-intro-lead">{lead}</div>
          </>
        ) : (
          <div className="bz-intro-knock" key="k">KLOPF… KLOPF…</div>
        )}
      </div>
      <div className="bz-intro-skip">{skip}</div>
    </div>
  )
}
