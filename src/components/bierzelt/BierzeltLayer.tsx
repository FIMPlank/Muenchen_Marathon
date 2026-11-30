import '@fontsource/silkscreen/400.css'
import '@fontsource/silkscreen/700.css'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/700.css'
import '../../styles/bierzelt.css'
import { useEffect } from 'react'
import { useApp } from '../../store/appStore'
import { ChantTicker } from '../ultras/ChantTicker'
import { BannerSweep } from './BannerSweep'
import { BierzeltBurst } from './BierzeltBurst'
import { BierzeltCanvas } from './BierzeltCanvas'
import { BierzeltCrowd } from './BierzeltCrowd'
import { Garland } from './Garland'
import { emitBz } from './events'

/**
 * Bierzelt-Rave layer for the regular München edition (Löwen-Modus off): foam bubbles, golden confetti, pretzel sparks,
 * string lights, swaying Lederhosen/Dirndl crowd, sweeping banners, LED chant board with Maßi, PROST burst.
 * Mounted by App; everything is pointer-events: none.
 */
export function BierzeltLayer() {
  const active = useApp((s) => s.edition === 'muenchen' && !s.krampusActive && !!s.me)
  return active ? <Inner /> : null
}

function Inner() {
  useEffect(() => {
    document.documentElement.dataset.bierzelt = '1'
    // celebrate fresh entries (own or from the group, < 5 s old)
    const seen = new Set(Object.keys(useApp.getState().checklist))
    let lastAt = 0
    const unsub = useApp.subscribe((s, prev) => {
      if (s.checklist === prev.checklist) return
      const now = Date.now()
      for (const e of Object.values(s.checklist)) {
        if (seen.has(e.id)) continue
        seen.add(e.id)
        if (now - Date.parse(e.created_at) >= 5000 || now - lastAt <= 2500) continue
        if (e.kind === 'mass' || e.kind === 'checkin') emitBz('prost')
        else if (e.kind === 'weissbier') emitBz('joker')
        else if (e.kind === 'brotzeit') emitBz('mahlzeit')
        else continue
        lastAt = now
      }
    })
    return () => {
      unsub()
      delete document.documentElement.dataset.bierzelt
    }
  }, [])
  return (
    <>
      <div className="bz-bg" aria-hidden>
        <div className="bz-bg-glow" />
        <div className="bz-bg-rauten" />
      </div>
      <BierzeltCanvas />
      <div className="bz-haze" aria-hidden />
      <Garland />
      <BierzeltCrowd />
      <BannerSweep />
      <ChantTicker theme="bierzelt" />
      <BierzeltBurst />
    </>
  )
}
